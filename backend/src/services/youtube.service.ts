import YTDlpWrap from "yt-dlp-wrap";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import { VideoInfo, VideoFormat } from "../types/video.types";

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const ALLOWED_VIDEO_CONTAINERS = new Set(["mp4", "webm", "mkv"]);
const ALLOWED_AUDIO_FORMATS = new Set(["mp3", "m4a", "opus", "wav"]);

const INFO_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const INFO_CACHE_MAX_ENTRIES = 100;
const STALE_FILE_MAX_AGE_MS = 60 * 60 * 1000; // 1 hour
const CONCURRENT_FRAGMENTS = String(
  Math.max(
    1,
    Math.min(16, Number(process.env.YT_DLP_CONCURRENT_FRAGMENTS) || 8),
  ),
);
const HTTP_CHUNK_SIZE = process.env.YT_DLP_HTTP_CHUNK_SIZE || "10M";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class YouTubeService {
  private ytDlp: YTDlpWrap;
  private downloadsDir: string;
  private ytDlpPath: string;
  private initialized: boolean = false;
  private initPromise: Promise<void> | null = null;
  private infoCache = new Map<string, CacheEntry<VideoInfo>>();
  private inflightInfo = new Map<string, Promise<VideoInfo>>();

  constructor() {
    const binaryName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
    this.ytDlpPath = path.join(process.cwd(), "bin", binaryName);
    this.ytDlp = new YTDlpWrap(this.ytDlpPath);
    this.downloadsDir = path.join(process.cwd(), "downloads");

    void this.cleanupStaleDownloads();
    const cleanupTimer = setInterval(
      () => void this.cleanupStaleDownloads(),
      30 * 60 * 1000,
    );
    cleanupTimer.unref();
  }

  private async cleanupStaleDownloads(): Promise<void> {
    try {
      const entries = await fsp.readdir(this.downloadsDir).catch(() => []);
      const now = Date.now();
      await Promise.all(
        entries.map(async (entry) => {
          const fullPath = path.join(this.downloadsDir, entry);
          try {
            const stat = await fsp.stat(fullPath);
            if (stat.isFile() && now - stat.mtimeMs > STALE_FILE_MAX_AGE_MS) {
              await fsp.unlink(fullPath);
            }
          } catch {
            // Ignore files removed concurrently
          }
        }),
      );
    } catch (error) {
      console.error("Failed to sweep stale downloads:", error);
    }
  }

  private async ensureYtDlpExists(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const binDir = path.join(process.cwd(), "bin");
      await Promise.all([
        fsp.mkdir(binDir, { recursive: true }),
        fsp.mkdir(this.downloadsDir, { recursive: true }),
      ]);

      if (!fs.existsSync(this.ytDlpPath)) {
        console.log("Downloading yt-dlp binary...");
        try {
          await YTDlpWrap.downloadFromGithub(this.ytDlpPath);
          console.log("yt-dlp binary downloaded successfully");
        } catch (error) {
          throw new Error(
            `Failed to download yt-dlp: ${error instanceof Error ? error.message : "Unknown error"}`,
          );
        }
      }

      this.initialized = true;
    })().finally(() => {
      this.initPromise = null;
    });

    return this.initPromise;
  }

  extractVideoId(url: string): string | null {
    try {
      const parsed = new URL(this.normalizeUrl(url));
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

  private getCacheKey(url: string): string {
    return this.extractVideoId(url) || this.normalizeUrl(url);
  }

  private getCachedInfo(cacheKey: string): VideoInfo | null {
    const entry = this.infoCache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.infoCache.delete(cacheKey);
      return null;
    }
    return entry.value;
  }

  private setCachedInfo(cacheKey: string, info: VideoInfo): void {
    if (this.infoCache.size >= INFO_CACHE_MAX_ENTRIES) {
      const oldestKey = this.infoCache.keys().next().value;
      if (oldestKey) this.infoCache.delete(oldestKey);
    }
    this.infoCache.set(cacheKey, {
      value: info,
      expiresAt: Date.now() + INFO_CACHE_TTL_MS,
    });
  }

  private sanitizeSuffix(raw?: string): string {
    if (!raw) return "";
    const cleaned = raw.replace(/[<>:"/\\|?*\r\n]/g, "").trim().slice(0, 48);
    return cleaned ? ` ${cleaned}` : "";
  }

  private isValidFormatId(formatId: string): boolean {
    return /^[a-zA-Z0-9._+-]{1,64}$/.test(formatId);
  }

  parseTimestampSeconds(value?: string): number | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;

    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const num = parseFloat(trimmed);
      return Number.isFinite(num) && num >= 0 ? num : null;
    }

    const parts = trimmed.split(":");
    if (parts.length < 2 || parts.length > 3) return null;
    if (!parts.every((p) => /^\d+(\.\d+)?$/.test(p))) return null;

    const nums = parts.map((p) => parseFloat(p));
    if (parts.length === 2) {
      const [mins, secs] = nums;
      if (secs >= 60) return null;
      return mins * 60 + secs;
    }
    const [hrs, mins, secs] = nums;
    if (mins >= 60 || secs >= 60) return null;
    return hrs * 3600 + mins * 60 + secs;
  }

  formatTimestamp(totalSeconds: number): string {
    const s = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const pad = (n: number) => n.toString().padStart(2, "0");
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  async getVideoInfo(url: string): Promise<VideoInfo> {
    const normalizedUrl = this.normalizeUrl(url);
    const cacheKey = this.getCacheKey(normalizedUrl);

    const cached = this.getCachedInfo(cacheKey);
    if (cached) return cached;

    const inflight = this.inflightInfo.get(cacheKey);
    if (inflight) return inflight;

    const promise = (async (): Promise<VideoInfo> => {
      await this.ensureYtDlpExists();

      try {
        const info = await this.ytDlp.getVideoInfo([
          "--no-playlist",
          "--no-warnings",
          "--socket-timeout",
          "15",
          "--js-runtimes",
          "node",
          "--",
          normalizedUrl,
        ]);

        const formats: VideoFormat[] = (info.formats || [])
          .filter(
            (f: any) => f.ext && (f.vcodec !== "none" || f.acodec !== "none"),
          )
          .map((f: any) => ({
            formatId: f.format_id,
            ext: f.ext,
            resolution: f.resolution || (f.height ? `${f.height}p` : "audio"),
            fps: typeof f.fps === "number" ? Math.round(f.fps) : undefined,
            filesize: f.filesize ?? f.filesize_approx,
            formatNote: f.format_note,
            vcodec: f.vcodec,
            acodec: f.acodec,
          }));

        const result: VideoInfo = {
          id: info.id,
          title: info.title,
          duration: info.duration,
          thumbnail: info.thumbnail,
          author: info.uploader || info.channel || "Unknown Channel",
          description: info.description,
          viewCount: info.view_count,
          uploadDate: info.upload_date,
          formats,
        };

        this.setCachedInfo(cacheKey, result);
        return result;
      } catch (error) {
        throw new Error(
          `Failed to fetch video info: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    })().finally(() => {
      this.inflightInfo.delete(cacheKey);
    });

    this.inflightInfo.set(cacheKey, promise);
    return promise;
  }

  private async resolveSuffix(
    url: string,
    options?: {
      format?: string;
      quality?: string;
      suffix?: string;
      startSec?: number | null;
      endSec?: number | null;
    },
  ): Promise<string> {
    const clipTag =
      options?.startSec !== null &&
      options?.startSec !== undefined &&
      options?.endSec !== null &&
      options?.endSec !== undefined
        ? ` [clip]`
        : "";

    if (options?.suffix) {
      return `${this.sanitizeSuffix(options.suffix)}${clipTag}`;
    }

    const format = options?.format;
    const quality = options?.quality;

    if (format === "audio") {
      return ` (${quality || "320kbps"})${clipTag}`;
    }

    if (quality && quality !== "best" && quality !== "highest") {
      return ` (${quality})${clipTag}`;
    }

    try {
      const info = await this.getVideoInfo(url);
      const heights =
        info.formats
          ?.filter((f) => f.vcodec && f.vcodec !== "none")
          ?.map((f) => {
            const match = f.resolution.match(/(\d+)x(\d+)/);
            if (match) return parseInt(match[2], 10);
            const h = parseInt(f.resolution, 10);
            return isNaN(h) ? 0 : h;
          }) || [];
      const maxHeight = heights.length > 0 ? Math.max(...heights) : 0;
      if (maxHeight > 0) {
        if (maxHeight >= 8640) return ` (16K)${clipTag}`;
        if (maxHeight >= 4320) return ` (8K)${clipTag}`;
        if (maxHeight >= 2160) return ` (4K)${clipTag}`;
        if (maxHeight >= 1440) return ` (1440p)${clipTag}`;
        return ` (${maxHeight}p)${clipTag}`;
      }
    } catch (e) {
      console.error("Failed to fetch video info for suffix:", e);
      return ` (Best)${clipTag}`;
    }

    return clipTag;
  }

  async downloadVideo(
    url: string,
    options?: {
      formatId?: string;
      format?: string;
      quality?: string;
      container?: string;
      audioFormat?: string;
      startTime?: string;
      endTime?: string;
      suffix?: string;
    },
  ): Promise<{ filePath: string; filename: string }> {
    await this.ensureYtDlpExists();

    const normalizedUrl = this.normalizeUrl(url);
    const jobId = crypto.randomUUID().replace(/-/g, "").slice(0, 12);

    try {
      const formatId = options?.formatId;
      const format = options?.format;
      const quality = options?.quality;
      const container = options?.container?.toLowerCase();
      const audioFormat = options?.audioFormat?.toLowerCase();

      if (formatId && !this.isValidFormatId(formatId)) {
        throw new Error("Invalid formatId parameter");
      }

      if (container && !ALLOWED_VIDEO_CONTAINERS.has(container)) {
        throw new Error("Unsupported video container format");
      }

      if (audioFormat && !ALLOWED_AUDIO_FORMATS.has(audioFormat)) {
        throw new Error("Unsupported audio format");
      }

      const startSec = this.parseTimestampSeconds(options?.startTime);
      const endSec = this.parseTimestampSeconds(options?.endTime);

      if (
        (options?.startTime && startSec === null) ||
        (options?.endTime && endSec === null)
      ) {
        throw new Error("Invalid clip timestamp format (use MM:SS or HH:MM:SS)");
      }

      if (startSec !== null && endSec !== null && endSec <= startSec) {
        throw new Error("Clip end time must be greater than start time");
      }

      const suffix = await this.resolveSuffix(normalizedUrl, {
        ...options,
        startSec,
        endSec,
      });

      const outputTemplate = path.join(
        this.downloadsDir,
        `${jobId}_%(title).120B.%(ext)s`,
      );

      const args = [
        "--output",
        outputTemplate,
        "--no-playlist",
        "--no-warnings",
        "--restrict-filenames",
        "--concurrent-fragments",
        CONCURRENT_FRAGMENTS,
        "--http-chunk-size",
        HTTP_CHUNK_SIZE,
        "--buffer-size",
        "16K",
        "--socket-timeout",
        "15",
        "--retries",
        "3",
        "--fragment-retries",
        "3",
        "--js-runtimes",
        "node",
      ];

      if (process.env.YT_DLP_FORCE_IPV4 === "true") {
        args.push("--force-ipv4");
      }

      if (startSec !== null || endSec !== null) {
        const startStr = startSec !== null ? this.formatTimestamp(startSec) : "00:00";
        const endStr = endSec !== null ? this.formatTimestamp(endSec) : "inf";
        args.push("--download-sections", `*${startStr}-${endStr}`);
        args.push("--force-keyframes-at-cuts");
      }

      if (formatId) {
        args.push("--format", `${formatId}+bestaudio/best`);
        if (container) {
          args.push("--merge-output-format", container);
        }
      } else if (format === "audio") {
        const targetAudioFmt = audioFormat || "mp3";
        const audioBitrate = quality === "128kbps" ? "128K" : "320K";
        args.push(
          "--format",
          "bestaudio/best",
          "--extract-audio",
          "--audio-format",
          targetAudioFmt,
          "--audio-quality",
          audioBitrate,
        );
      } else {
        if (quality && quality !== "best" && quality !== "highest") {
          const height = parseInt(quality, 10);
          if (!isNaN(height) && height > 0) {
            args.push("--format", `bestvideo[height<=${height}]+bestaudio/best`);
          } else {
            args.push("--format", "bestvideo+bestaudio/best");
          }
        } else {
          args.push("--format", "bestvideo+bestaudio/best");
        }
        if (container) {
          args.push("--merge-output-format", container);
        }
      }

      args.push("--", normalizedUrl);

      console.log("Starting download job:", jobId);
      await this.ytDlp.execPromise(args);

      const dirEntries = await fsp.readdir(this.downloadsDir);
      const matchingNames = dirEntries.filter(
        (name) =>
          name.startsWith(`${jobId}_`) &&
          !name.endsWith(".part") &&
          !name.endsWith(".ytdl"),
      );

      const files = (
        await Promise.all(
          matchingNames.map(async (filename) => {
            const fullPath = path.join(this.downloadsDir, filename);
            const stat = await fsp.stat(fullPath);
            return {
              filename,
              path: fullPath,
              time: stat.mtimeMs,
            };
          }),
        )
      ).sort((a, b) => b.time - a.time);

      if (files.length === 0) {
        throw new Error("Download completed but output file was not found");
      }

      const downloadedFile = files[0];
      const baseFilename = downloadedFile.filename.slice(jobId.length + 1);
      const ext = path.extname(baseFilename);
      const nameWithoutExt = path.basename(baseFilename, ext).replace(/_/g, " ");
      const cleanFilename = `${nameWithoutExt}${suffix}${ext}`;

      return {
        filePath: downloadedFile.path,
        filename: cleanFilename,
      };
    } catch (error) {
      void this.cleanupJobFiles(jobId);
      console.error("Download error:", error);
      throw new Error(
        `Failed to download video: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  private async cleanupJobFiles(jobId: string): Promise<void> {
    try {
      const entries = await fsp.readdir(this.downloadsDir).catch(() => []);
      await Promise.all(
        entries
          .filter((name) => name.startsWith(`${jobId}_`))
          .map((name) =>
            fsp.unlink(path.join(this.downloadsDir, name)).catch(() => {}),
          ),
      );
    } catch {
      // Best-effort cleanup
    }
  }

  normalizeUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  validateUrl(url: string): boolean {
    try {
      const parsed = new URL(this.normalizeUrl(url));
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
