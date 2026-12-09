import YTDlpWrap from "yt-dlp-wrap";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import { VideoInfo, VideoFormat } from "../types/video.types";

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const INFO_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const INFO_CACHE_MAX_ENTRIES = 100;
const STALE_FILE_MAX_AGE_MS = 60 * 60 * 1000; // 1 hour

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

  constructor() {
    const binaryName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
    this.ytDlpPath = path.join(process.cwd(), "bin", binaryName);
    this.ytDlp = new YTDlpWrap(this.ytDlpPath);
    this.downloadsDir = path.join(process.cwd(), "downloads");

    this.cleanupStaleDownloads();
    const cleanupTimer = setInterval(
      () => this.cleanupStaleDownloads(),
      30 * 60 * 1000,
    );
    cleanupTimer.unref();
  }

  private cleanupStaleDownloads(): void {
    try {
      if (!fs.existsSync(this.downloadsDir)) return;
      const now = Date.now();
      for (const entry of fs.readdirSync(this.downloadsDir)) {
        const fullPath = path.join(this.downloadsDir, entry);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.isFile() && now - stat.mtimeMs > STALE_FILE_MAX_AGE_MS) {
            fs.unlinkSync(fullPath);
          }
        } catch {
          // Ignore files removed concurrently
        }
      }
    } catch (error) {
      console.error("Failed to sweep stale downloads:", error);
    }
  }

  private async ensureYtDlpExists(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const binDir = path.join(process.cwd(), "bin");
      if (!fs.existsSync(binDir)) {
        fs.mkdirSync(binDir, { recursive: true });
      }

      if (!fs.existsSync(this.downloadsDir)) {
        fs.mkdirSync(this.downloadsDir, { recursive: true });
      }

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

  private getCachedInfo(url: string): VideoInfo | null {
    const entry = this.infoCache.get(url);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.infoCache.delete(url);
      return null;
    }
    return entry.value;
  }

  private setCachedInfo(url: string, info: VideoInfo): void {
    if (this.infoCache.size >= INFO_CACHE_MAX_ENTRIES) {
      const oldestKey = this.infoCache.keys().next().value;
      if (oldestKey) this.infoCache.delete(oldestKey);
    }
    this.infoCache.set(url, {
      value: info,
      expiresAt: Date.now() + INFO_CACHE_TTL_MS,
    });
  }

  private sanitizeSuffix(raw?: string): string {
    if (!raw) return "";
    const cleaned = raw.replace(/[<>:"/\\|?*\r\n]/g, "").trim().slice(0, 40);
    return cleaned ? ` ${cleaned}` : "";
  }

  private isValidFormatId(formatId: string): boolean {
    return /^[a-zA-Z0-9._+-]{1,64}$/.test(formatId);
  }

  async getVideoInfo(url: string): Promise<VideoInfo> {
    const normalizedUrl = this.normalizeUrl(url);
    const cached = this.getCachedInfo(normalizedUrl);
    if (cached) return cached;

    await this.ensureYtDlpExists();

    try {
      const info = await this.ytDlp.getVideoInfo([
        "--no-playlist",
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

      this.setCachedInfo(normalizedUrl, result);
      return result;
    } catch (error) {
      throw new Error(
        `Failed to fetch video info: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  private async resolveSuffix(
    url: string,
    options?: { format?: string; quality?: string; suffix?: string },
  ): Promise<string> {
    if (options?.suffix) {
      return this.sanitizeSuffix(options.suffix);
    }

    const format = options?.format;
    const quality = options?.quality;

    if (format === "audio") {
      return ` (${quality || "320kbps"})`;
    }

    if (quality && quality !== "best" && quality !== "highest") {
      return ` (${quality})`;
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
        if (maxHeight >= 8640) return " (16K)";
        if (maxHeight >= 4320) return " (8K)";
        if (maxHeight >= 2160) return " (4K)";
        if (maxHeight >= 1440) return " (1440p)";
        return ` (${maxHeight}p)`;
      }
    } catch (e) {
      console.error("Failed to fetch video info for suffix:", e);
      return " (Best)";
    }

    return "";
  }

  async downloadVideo(
    url: string,
    options?: {
      formatId?: string;
      format?: string;
      quality?: string;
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

      if (formatId && !this.isValidFormatId(formatId)) {
        throw new Error("Invalid formatId parameter");
      }

      const suffix = await this.resolveSuffix(normalizedUrl, options);

      const outputTemplate = path.join(
        this.downloadsDir,
        `${jobId}_%(title).120B.%(ext)s`,
      );

      const args = [
        "--output",
        outputTemplate,
        "--no-playlist",
        "--restrict-filenames",
        "--js-runtimes",
        "node",
      ];

      if (formatId) {
        args.push("--format", `${formatId}+bestaudio/best`);
      } else if (format === "audio") {
        const audioBitrate = quality === "128kbps" ? "128K" : "320K";
        args.push(
          "--format",
          "bestaudio/best",
          "--extract-audio",
          "--audio-format",
          "mp3",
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
      }

      args.push("--", normalizedUrl);

      console.log("Starting download job:", jobId);
      await this.ytDlp.execPromise(args);

      const files = fs
        .readdirSync(this.downloadsDir)
        .filter(
          (name) =>
            name.startsWith(`${jobId}_`) &&
            !name.endsWith(".part") &&
            !name.endsWith(".ytdl"),
        )
        .map((filename) => {
          const fullPath = path.join(this.downloadsDir, filename);
          return {
            filename,
            path: fullPath,
            time: fs.statSync(fullPath).mtimeMs,
          };
        })
        .sort((a, b) => b.time - a.time);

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
      // Remove any partial files created for this failed job
      this.cleanupJobFiles(jobId);
      console.error("Download error:", error);
      throw new Error(
        `Failed to download video: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  private cleanupJobFiles(jobId: string): void {
    try {
      if (!fs.existsSync(this.downloadsDir)) return;
      for (const name of fs.readdirSync(this.downloadsDir)) {
        if (name.startsWith(`${jobId}_`)) {
          fs.unlink(path.join(this.downloadsDir, name), () => {});
        }
      }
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
