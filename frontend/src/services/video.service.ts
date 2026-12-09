import {
  VideoInfo,
  DownloadRequest,
  DownloadJobProgress,
  ErrorResponse,
} from "../types/video.types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.ytdler.live";

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;
const CLIENT_CACHE_MAX_ENTRIES = 50;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const infoCache = new Map<string, CacheEntry<VideoInfo>>();
const inflightInfo = new Map<string, Promise<VideoInfo>>();

export class RateLimitError extends Error {
  retryAfterSeconds: number;

  constructor(message: string, retryAfterSeconds: number) {
    super(message);
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class VideoService {
  static extractVideoId(url: string): string | null {
    try {
      const trimmed = url.trim();
      const withScheme = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      const parsed = new URL(withScheme);
      const host = parsed.hostname.toLowerCase();
      if (host === "youtu.be" || host === "www.youtu.be") {
        const id = parsed.pathname.split("/").filter(Boolean)[0];
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const match = parsed.pathname.match(
        /^\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/,
      );
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  private static getCacheKey(url: string): string {
    return this.extractVideoId(url) || url.trim();
  }

  private static getCachedInfo(cacheKey: string): VideoInfo | null {
    const entry = infoCache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      infoCache.delete(cacheKey);
      return null;
    }
    return entry.value;
  }

  private static setCachedInfo(cacheKey: string, info: VideoInfo): void {
    if (infoCache.size >= CLIENT_CACHE_MAX_ENTRIES) {
      const oldestKey = infoCache.keys().next().value;
      if (oldestKey) infoCache.delete(oldestKey);
    }
    infoCache.set(cacheKey, {
      value: info,
      expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
    });
  }

  static getDownloadUrl(request: DownloadRequest): string {
    const params = new URLSearchParams({ url: request.url });
    if (request.formatId) params.set("formatId", request.formatId);
    if (request.audioFormatId) params.set("audioFormatId", request.audioFormatId);
    if (request.format) params.set("format", request.format);
    if (request.quality) params.set("quality", request.quality);
    if (request.container) params.set("container", request.container);
    if (request.audioFormat) params.set("audioFormat", request.audioFormat);
    if (request.startTime) params.set("startTime", request.startTime);
    if (request.endTime) params.set("endTime", request.endTime);
    if (request.subLang) params.set("subLang", request.subLang);
    if (request.embedSubs) params.set("embedSubs", "true");
    if (request.suffix) params.set("suffix", request.suffix);
    return `${API_BASE_URL}/api/video/download?${params.toString()}`;
  }

  static getSubtitlesUrl(
    url: string,
    lang: string,
    format: "srt" | "vtt" = "srt",
  ): string {
    const params = new URLSearchParams({ url, lang, format });
    return `${API_BASE_URL}/api/video/subtitles?${params.toString()}`;
  }

  static getThumbnailDownloadUrl(url: string): string {
    const params = new URLSearchParams({ url });
    return `${API_BASE_URL}/api/video/thumbnail?${params.toString()}`;
  }

  static getServerlessThumbnailUrl(videoId: string): string {
    return `/api/serverless/thumbnail?v=${encodeURIComponent(videoId)}`;
  }

  static getServerlessDownloadUrl(
    videoId: string,
    itag: number | string,
    name?: string,
  ): string {
    const params = new URLSearchParams({
      v: videoId,
      itag: String(itag),
    });
    if (name) params.set("name", name);
    return `/api/serverless/download?${params.toString()}`;
  }

  static getOptimizedThumbnail(
    videoId: string | undefined,
    size: "preview" | "thumb",
    fallbackUrl?: string,
  ): string {
    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      const variant = size === "preview" ? "sddefault" : "mqdefault";
      return `https://i.ytimg.com/vi_webp/${videoId}/${variant}.webp`;
    }
    return fallbackUrl || "";
  }

  static triggerBrowserDownload(downloadUrl: string, filename?: string): void {
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename || "";
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
    }, 1000);
  }

  static getJobFileUrl(downloadPath: string): string {
    if (downloadPath.startsWith("http://") || downloadPath.startsWith("https://")) {
      return downloadPath;
    }
    return `${API_BASE_URL}${downloadPath}`;
  }

  static async startDownloadJob(
    request: DownloadRequest,
  ): Promise<{ jobId: string }> {
    const response = await fetch(`${API_BASE_URL}/api/video/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      let message = "Failed to start download job";
      let retryAfter = Number(response.headers.get("Retry-After") || "0");
      try {
        const error: ErrorResponse & { retryAfterSeconds?: number } =
          await response.json();
        message = error.error || error.details || message;
        if (typeof error.retryAfterSeconds === "number") {
          retryAfter = error.retryAfterSeconds;
        }
      } catch {
        // Non-JSON response
      }
      if (response.status === 429) {
        throw new RateLimitError(message, Math.max(1, retryAfter || 15));
      }
      throw new Error(message);
    }

    return await response.json();
  }

  static subscribeJobProgress(
    jobId: string,
    onProgress: (progress: DownloadJobProgress) => void,
    onConnectionError?: () => void,
  ): () => void {
    const source = new EventSource(
      `${API_BASE_URL}/api/video/jobs/${encodeURIComponent(jobId)}/events`,
    );

    source.onmessage = (event) => {
      try {
        const parsed: DownloadJobProgress = JSON.parse(event.data);
        onProgress(parsed);
        if (parsed.status === "ready" || parsed.status === "error") {
          source.close();
        }
      } catch {
        // Ignore malformed event payloads
      }
    };

    source.onerror = () => {
      source.close();
      onConnectionError?.();
    };

    return () => {
      source.close();
    };
  }

  static prefetchVideoInfo(url: string): void {
    const trimmed = url.trim();
    if (!this.validateUrl(trimmed)) return;
    const cacheKey = this.getCacheKey(trimmed);
    if (this.getCachedInfo(cacheKey) || inflightInfo.has(cacheKey)) return;

    void this.getVideoInfo(trimmed).catch(() => {});
  }

  static async getVideoInfo(
    url: string,
    signal?: AbortSignal,
  ): Promise<VideoInfo> {
    const trimmed = url.trim();
    const cacheKey = this.getCacheKey(trimmed);

    const cached = this.getCachedInfo(cacheKey);
    if (cached) return cached;

    const existing = inflightInfo.get(cacheKey);
    if (existing) return existing;

    const promise = (async (): Promise<VideoInfo> => {
      try {
        let shouldTryServerless = false;
        let primaryError: Error | null = null;

        try {
          const response = await fetch(
            `${API_BASE_URL}/api/video/info?url=${encodeURIComponent(trimmed)}`,
            { signal },
          );

          if (response.ok) {
            const data: VideoInfo = await response.json();
            this.setCachedInfo(cacheKey, data);

            if (typeof window !== "undefined" && (data.id || data.thumbnail)) {
              const img = new window.Image();
              img.src = this.getOptimizedThumbnail(
                data.id,
                "preview",
                data.thumbnail,
              );
            }

            return data;
          }

          let message = "Failed to fetch video info";
          let retryAfter = Number(response.headers.get("Retry-After") || "0");
          try {
            const error: ErrorResponse & { retryAfterSeconds?: number } =
              await response.json();
            message = error.error || error.details || message;
            if (typeof error.retryAfterSeconds === "number") {
              retryAfter = error.retryAfterSeconds;
            }
          } catch {
            // Non-JSON response
          }
          if (response.status === 429) {
            throw new RateLimitError(message, Math.max(1, retryAfter || 30));
          }
          if (response.status >= 500) {
            shouldTryServerless = true;
            primaryError = new Error(message);
          } else {
            throw new Error(message);
          }
        } catch (err) {
          if (err instanceof RateLimitError) throw err;
          if (signal?.aborted) throw err;
          // Network/offline error or 5xx: fall back to Cloudflare Pages serverless API
          shouldTryServerless = true;
          primaryError =
            err instanceof Error
              ? err
              : new Error("Download server is temporarily unreachable.");
        }

        if (shouldTryServerless && typeof window !== "undefined") {
          try {
            const fallbackRes = await fetch(
              `/api/serverless/info?url=${encodeURIComponent(trimmed)}`,
              { signal },
            );
            if (fallbackRes.ok) {
              const fallbackData: VideoInfo = await fallbackRes.json();
              fallbackData.backendOffline = true;
              this.setCachedInfo(cacheKey, fallbackData);
              return fallbackData;
            }
          } catch {
            // Serverless endpoint not available (e.g. local next dev without wrangler)
          }
        }

        throw (
          primaryError ||
          new Error(
            "Download server is temporarily unreachable. Please try again in a moment.",
          )
        );
      } catch (error) {
        throw error instanceof Error
          ? error
          : new Error("Failed to fetch video info");
      }
    })().finally(() => {
      inflightInfo.delete(cacheKey);
    });

    inflightInfo.set(cacheKey, promise);
    return promise;
  }

  static validateUrl(url: string): boolean {
    try {
      const trimmed = url.trim();
      const withScheme = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      const parsed = new URL(withScheme);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return false;
      }
      if (!ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) {
        return false;
      }
      return parsed.pathname.length > 1;
    } catch {
      return false;
    }
  }
}
