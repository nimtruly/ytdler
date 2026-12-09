import {
  VideoInfo,
  DownloadRequest,
  ErrorResponse,
} from "../types/video.types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CLIENT_CACHE_MAX_ENTRIES = 50;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const infoCache = new Map<string, CacheEntry<VideoInfo>>();
const inflightInfo = new Map<string, Promise<VideoInfo>>();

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
    if (request.format) params.set("format", request.format);
    if (request.quality) params.set("quality", request.quality);
    if (request.suffix) params.set("suffix", request.suffix);
    return `${API_BASE_URL}/api/video/download?${params.toString()}`;
  }

  static prefetchVideoInfo(url: string): void {
    const trimmed = url.trim();
    if (!this.validateUrl(trimmed)) return;
    const cacheKey = this.getCacheKey(trimmed);
    if (this.getCachedInfo(cacheKey) || inflightInfo.has(cacheKey)) return;

    void this.getVideoInfo(trimmed).catch(() => {
      // Ignore silent background prefetch errors
    });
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
        const response = await fetch(
          `${API_BASE_URL}/api/video/info?url=${encodeURIComponent(trimmed)}`,
          { signal },
        );

        if (!response.ok) {
          let message = "Failed to fetch video info";
          try {
            const error: ErrorResponse = await response.json();
            message = error.error || error.details || message;
          } catch {
            // Response body was not JSON
          }
          throw new Error(message);
        }

        const data: VideoInfo = await response.json();
        this.setCachedInfo(cacheKey, data);

        // Preload thumbnail image in browser cache immediately
        if (typeof window !== "undefined" && data.thumbnail) {
          const img = new window.Image();
          img.src = data.thumbnail;
        }

        return data;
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

  static async downloadVideo(
    request: DownloadRequest,
  ): Promise<{ message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/video/download`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      });

      const contentType = response.headers.get("Content-Type") || "";

      if (!response.ok) {
        if (contentType.includes("application/json")) {
          const error: ErrorResponse = await response.json();
          throw new Error(
            error.error || error.details || "Failed to download video",
          );
        }
        throw new Error(`Download failed with status: ${response.status}`);
      }

      if (contentType.includes("application/json")) {
        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }
        return { message: data.message || "Download completed" };
      }

      const contentDisposition = response.headers.get("Content-Disposition");
      let filename = "video.mp4";

      if (contentDisposition) {
        const utf8Match = contentDisposition.match(
          /filename\*=UTF-8''([^;\n]+)/i,
        );
        const asciiMatch = contentDisposition.match(
          /filename=["']?([^"';\n]+)["']?/i,
        );
        if (utf8Match?.[1]) {
          filename = decodeURIComponent(utf8Match[1]);
        } else if (asciiMatch?.[1]) {
          filename = decodeURIComponent(asciiMatch[1]);
        }
      }

      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error("Downloaded file is empty");
      }

      const objectUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl);
        a.remove();
      }, 100);

      return { message: "Download completed successfully" };
    } catch (error) {
      console.error("Download error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to download video");
    }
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
