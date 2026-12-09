import YTDlpWrap from "yt-dlp-wrap";
import { execFileSync } from "child_process";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import { VideoInfo, VideoFormat, SubtitleTrack } from "../types/video.types";
import type { JobProgressEvent } from "./job.manager";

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
const ALLOWED_SUB_FORMATS = new Set(["srt", "vtt"]);

const INFO_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const INFO_CACHE_MAX_ENTRIES = 100;
const RAW_INFO_CACHE_MAX_ENTRIES = 50;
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
  private aria2cPath: string | null = null;
  private infoCache = new Map<string, CacheEntry<VideoInfo>>();
  private rawInfoCache = new Map<string, CacheEntry<string>>();
  private inflightInfo = new Map<string, Promise<VideoInfo>>();

  constructor() {
    const binaryName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
    this.ytDlpPath = path.join(process.cwd(), "bin", binaryName);
    this.ytDlp = new YTDlpWrap(this.ytDlpPath);
    this.downloadsDir = path.join(process.cwd(), "downloads");
    this.aria2cPath = this.detectAria2c();

    void this.ensureYtDlpExists().catch(() => {});
    void this.cleanupStaleDownloads();
    const cleanupTimer = setInterval(
      () => void this.cleanupStaleDownloads(),
      30 * 60 * 1000,
    );
    cleanupTimer.unref();
  }

  private detectAria2c(): string | null {
    const exeName = process.platform === "win32" ? "aria2c.exe" : "aria2c";
    const localBin = path.join(process.cwd(), "bin", exeName);
    if (fs.existsSync(localBin)) return localBin;

    if (process.platform === "win32" && process.env.LOCALAPPDATA) {
      const wingetLink = path.join(
        process.env.LOCALAPPDATA,
        "Microsoft",
        "WinGet",
        "Links",
        "aria2c.exe",
      );
      if (fs.existsSync(wingetLink)) return wingetLink;
    }

    try {
      const locator = process.platform === "win32" ? "where" : "which";
      const out = execFileSync(locator, [exeName], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      });
      const first = out.split(/\r?\n/).find((l) => l.trim().length > 0);
      return first ? first.trim() : null;
    } catch {
      return null;
    }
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

  private getCachedRawInfo(cacheKey: string): string | null {
    const entry = this.rawInfoCache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.rawInfoCache.delete(cacheKey);
      return null;
    }
    return entry.value;
  }

  private setCachedRawInfo(cacheKey: string, rawJson: string): void {
    if (this.rawInfoCache.size >= RAW_INFO_CACHE_MAX_ENTRIES) {
      const oldestKey = this.rawInfoCache.keys().next().value;
      if (oldestKey) this.rawInfoCache.delete(oldestKey);
    }
    this.rawInfoCache.set(cacheKey, {
      value: rawJson,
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

  private isValidSubLang(lang: string): boolean {
    return /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(lang);
  }

  private extractSubtitleTracks(info: any): SubtitleTrack[] {
    const seen = new Set<string>();
    const tracks: SubtitleTrack[] = [];

    const addFromMap = (map: Record<string, any[]> | undefined, isAuto: boolean) => {
      if (!map || typeof map !== "object") return;
      for (const [lang, entries] of Object.entries(map)) {
        if (!this.isValidSubLang(lang) || seen.has(lang)) continue;
        seen.add(lang);
        const first = Array.isArray(entries) ? entries[0] : null;
        tracks.push({
          lang,
          name: first?.name || lang.toUpperCase(),
          ...(isAuto ? { isAuto: true } : {}),
        });
      }
    };

    addFromMap(info.subtitles, false);
    addFromMap(info.automatic_captions, true);

    return tracks.slice(0, 25);
  }

  parseTimestampSeconds(value?: string): number | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 16) return null;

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
        const rawJson = await this.ytDlp.execPromise([
          "--dump-single-json",
          "--skip-download",
          "--no-playlist",
          "--no-warnings",
          "--no-check-formats",
          "--extractor-args",
          "youtube:skip=hls,translated_subs",
          "--socket-timeout",
          "15",
          "--js-runtimes",
          "node",
          "--",
          normalizedUrl,
        ]);
        const jsonLine = rawJson
          .trim()
          .split(/\r?\n/)
          .reverse()
          .find((line) => line.trim().startsWith("{"));
        if (!jsonLine) {
          throw new Error("yt-dlp returned no JSON metadata");
        }
        const info = JSON.parse(jsonLine);

        const rawFormats: any[] = (info.formats || []).filter(
          (f: any) => f.ext && (f.vcodec !== "none" || f.acodec !== "none"),
        );
        const hasNonHls = rawFormats.some(
          (f) => !String(f.protocol || "").startsWith("m3u8"),
        );
        const deduped = new Map<string, any>();
        for (const f of rawFormats) {
          if (hasNonHls && String(f.protocol || "").startsWith("m3u8")) continue;
          if (/-drc$/i.test(String(f.format_id || ""))) continue;

          const hasVideo = Boolean(f.vcodec && f.vcodec !== "none");
          const hasAudio = Boolean(f.acodec && f.acodec !== "none");
          const vPrefix = hasVideo ? String(f.vcodec).split(".")[0] : "";
          const aPrefix = hasAudio ? String(f.acodec).split(".")[0] : "";

          let key: string;
          if (hasVideo) {
            const h = typeof f.height === "number" ? f.height : 0;
            const fpsBucket = typeof f.fps === "number" && f.fps > 30 ? 60 : 30;
            key = `v:${h}:${fpsBucket}:${vPrefix}:${f.ext}`;
          } else {
            const abrBucket = Math.round((Number(f.abr || f.tbr) || 0) / 16) * 16;
            key = `a:${aPrefix}:${f.ext}:${abrBucket}`;
          }

          const existing = deduped.get(key);
          const score =
            (Number(f.vbr || f.abr || f.tbr) || 0) * 1000 +
            (Number(f.filesize ?? f.filesize_approx) || 0) / 1e6;
          const prevScore = existing
            ? (Number(existing.vbr || existing.abr || existing.tbr) || 0) * 1000 +
              (Number(existing.filesize ?? existing.filesize_approx) || 0) / 1e6
            : -1;
          if (!existing || score > prevScore) {
            deduped.set(key, f);
          }
        }

        const formats: VideoFormat[] = Array.from(deduped.values()).map((f: any) => {
          const hasVideo = Boolean(f.vcodec && f.vcodec !== "none");
          const hasAudio = Boolean(f.acodec && f.acodec !== "none");
          const vbr = typeof f.vbr === "number" ? Math.round(f.vbr) : undefined;
          const abr = typeof f.abr === "number" ? Math.round(f.abr) : undefined;
          const tbr =
            !vbr && !abr && typeof f.tbr === "number"
              ? Math.round(f.tbr)
              : undefined;
          const filesize = f.filesize ?? f.filesize_approx;

          const item: VideoFormat = {
            formatId: f.format_id,
            ext: f.ext,
            resolution: f.height ? `${f.height}p` : f.resolution || "audio",
          };
          if (typeof f.fps === "number" && hasVideo) item.fps = Math.round(f.fps);
          if (typeof filesize === "number" && filesize > 0) item.filesize = filesize;
          if (hasVideo) item.vcodec = String(f.vcodec).split(".")[0];
          if (hasAudio) item.acodec = String(f.acodec).split(".")[0];
          if (vbr) item.vbr = vbr;
          if (abr) item.abr = abr;
          if (tbr) item.tbr = tbr;
          return item;
        });

        const rawDesc = typeof info.description === "string" ? info.description.trim() : "";
        const description =
          rawDesc.length > 500 ? `${rawDesc.slice(0, 500).trimEnd()}...` : rawDesc || undefined;

        const result: VideoInfo = {
          id: info.id,
          title: info.title,
          duration: info.duration,
          thumbnail: info.thumbnail,
          author: info.uploader || info.channel || "Unknown Channel",
          ...(description ? { description } : {}),
          viewCount: info.view_count,
          uploadDate: info.upload_date,
          formats,
          subtitles: this.extractSubtitleTracks(info),
        };

        this.setCachedInfo(cacheKey, result);
        this.setCachedRawInfo(cacheKey, jsonLine);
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

    // Read from in-memory cache only (0 ms) to avoid spawning an extra yt-dlp process
    const cached = this.getCachedInfo(this.getCacheKey(url));
    if (cached) {
      const heights =
        cached.formats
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
    }

    return ` (Best)${clipTag}`;
  }

  private async buildDownloadArgs(
    normalizedUrl: string,
    jobId: string,
    options?: {
      formatId?: string;
      audioFormatId?: string;
      format?: string;
      quality?: string;
      container?: string;
      audioFormat?: string;
      startTime?: string;
      endTime?: string;
      subLang?: string;
      embedSubs?: boolean;
      suffix?: string;
    },
    useCachedInfoJson: boolean = true,
  ): Promise<{ args: string[]; suffix: string; infoJsonPath: string | null }> {
    const formatId = options?.formatId;
    const audioFormatId = options?.audioFormatId;
    const format = options?.format;
    const quality = options?.quality;
    const container = options?.container?.toLowerCase();
    const audioFormat = options?.audioFormat?.toLowerCase();

    if (formatId && !this.isValidFormatId(formatId)) {
      throw new Error("Invalid formatId parameter");
    }

    if (audioFormatId && !this.isValidFormatId(audioFormatId)) {
      throw new Error("Invalid audioFormatId parameter");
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

    const isClip = startSec !== null || endSec !== null;

    if (isClip) {
      const startStr =
        startSec !== null ? this.formatTimestamp(startSec) : "00:00";
      const endStr = endSec !== null ? this.formatTimestamp(endSec) : "inf";
      // Fast keyframe stream-copy by default (avoids slow ffmpeg re-encoding)
      args.push("--download-sections", `*${startStr}-${endStr}`);
    } else if (this.aria2cPath) {
      // 16 parallel HTTPS connections per stream when aria2c is available
      args.push(
        "--downloader",
        this.aria2cPath,
        "--downloader-args",
        "aria2c:-x 16 -s 16 -k 1M --min-split-size=1M",
      );
    }

    if (format === "audio") {
      const targetAudioFmt = audioFormat || "mp3";
      const audioBitrate = quality === "128kbps" ? "128K" : "320K";
      // Prefer exact user-chosen audio stream if provided, else native m4a/opus fast-path
      const audioSelector = audioFormatId
        ? `${audioFormatId}/bestaudio/best`
        : targetAudioFmt === "m4a"
          ? "bestaudio[ext=m4a]/bestaudio/best"
          : targetAudioFmt === "opus"
            ? "bestaudio[ext=webm]/bestaudio/best"
            : "bestaudio/best";
      args.push(
        "--format",
        audioSelector,
        "--extract-audio",
        "--audio-format",
        targetAudioFmt,
        "--audio-quality",
        audioBitrate,
      );
    } else if (formatId) {
      const formatExpr = audioFormatId
        ? `${formatId}+${audioFormatId}/${formatId}+bestaudio/best`
        : `${formatId}+bestaudio/best`;
      args.push("--format", formatExpr);
      if (container) {
        args.push("--merge-output-format", container);
      }
    } else {
      const preferMp4 = !container || container === "mp4";
      const audioPart = audioFormatId || (preferMp4 ? "bestaudio[ext=m4a]" : "bestaudio");
      if (quality && quality !== "best" && quality !== "highest") {
        const height = parseInt(quality, 10);
        if (!isNaN(height) && height > 0) {
          args.push(
            "--format",
            preferMp4
              ? `bestvideo[height<=${height}][ext=mp4]+${audioPart}/bestvideo[height<=${height}]+bestaudio/best`
              : `bestvideo[height<=${height}]+${audioPart}/bestvideo[height<=${height}]+bestaudio/best`,
          );
        } else {
          args.push(
            "--format",
            preferMp4
              ? `bestvideo[ext=mp4]+${audioPart}/bestvideo+bestaudio/best`
              : `bestvideo+${audioPart}/bestvideo+bestaudio/best`,
          );
        }
      } else {
        args.push(
          "--format",
          preferMp4
            ? `bestvideo[ext=mp4]+${audioPart}/bestvideo+bestaudio/best`
            : `bestvideo+${audioPart}/bestvideo+bestaudio/best`,
        );
      }
      if (container) {
        args.push("--merge-output-format", container);
      }
    }

    if (options?.embedSubs && options?.subLang) {
      if (!this.isValidSubLang(options.subLang)) {
        throw new Error("Invalid subtitle language code");
      }
      args.push(
        "--write-subs",
        "--write-auto-subs",
        "--sub-langs",
        options.subLang,
        "--embed-subs",
      );
    }

    let infoJsonPath: string | null = null;
    if (useCachedInfoJson) {
      const cachedRaw = this.getCachedRawInfo(this.getCacheKey(normalizedUrl));
      if (cachedRaw) {
        infoJsonPath = path.join(this.downloadsDir, `${jobId}.info.json`);
        await fsp.writeFile(infoJsonPath, cachedRaw, "utf8");
        args.push("--load-info-json", infoJsonPath);
      }
    }

    if (!infoJsonPath) {
      args.push(
        "--extractor-args",
        options?.embedSubs ? "youtube:skip=hls" : "youtube:skip=hls,translated_subs",
        "--",
        normalizedUrl,
      );
    }

    return { args, suffix, infoJsonPath };
  }

  private async resolveCompletedJobFile(
    jobId: string,
    suffix: string,
  ): Promise<{ filePath: string; filename: string; sizeBytes: number }> {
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
            size: stat.size,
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
      sizeBytes: downloadedFile.size,
    };
  }

  private runDownloadProcess(
    args: string[],
    onUpdate: (patch: Partial<JobProgressEvent>, filePath?: string) => void,
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const emitter = this.ytDlp.exec(["--newline", ...args]);
      let stderrBuffer = "";
      let lastRawPct = 0;
      let streamIndex = 0;
      let maxMapped = 4;
      let emittedConverting = false;

      const emitDownloadPercent = (
        rawPct: number,
        stage: string,
        speed?: string,
        eta?: string,
      ) => {
        if (rawPct + 20 < lastRawPct) {
          streamIndex = Math.min(1, streamIndex + 1);
        }
        lastRawPct = rawPct;
        const mapped =
          streamIndex === 0
            ? Math.round(4 + rawPct * 0.61) // 4% -> 65%
            : Math.round(65 + rawPct * 0.23); // 65% -> 88%
        maxMapped = Math.max(maxMapped, Math.min(88, mapped));
        onUpdate({
          status: "downloading",
          percent: maxMapped,
          stage,
          speed,
          eta,
        });
      };

      emitter.on("progress", (progress) => {
        const rawPct =
          typeof progress.percent === "number" ? progress.percent : 0;
        emitDownloadPercent(
          rawPct,
          streamIndex === 0 ? "Downloading video..." : "Downloading audio...",
          progress.currentSpeed || undefined,
          progress.eta || undefined,
        );
      });

      emitter.on("ytDlpEvent", (eventType, eventData) => {
        const typeLower = (eventType || "").toLowerCase();
        const line = String(eventData || "");
        // Parse aria2c progress lines e.g. "(45%)" and "DL:12MiB" "ETA:2s"
        if (line.includes("%)") && line.includes("DL:")) {
          const pctMatch = line.match(/\((\d{1,3})%\)/);
          const speedMatch = line.match(/DL:([^\s\]]+)/);
          const etaMatch = line.match(/ETA:([^\s\]]+)/);
          if (pctMatch) {
            emitDownloadPercent(
              Number(pctMatch[1]),
              "Downloading (16x)...",
              speedMatch ? `${speedMatch[1]}/s` : undefined,
              etaMatch ? etaMatch[1] : undefined,
            );
            return;
          }
        }
        if (
          typeLower.includes("merger") ||
          typeLower.includes("extractaudio") ||
          typeLower.includes("ffmpeg") ||
          typeLower.includes("videoconvertor") ||
          typeLower.includes("embedsubtitle")
        ) {
          if (!emittedConverting) {
            emittedConverting = true;
            onUpdate({
              status: "converting",
              percent: 92,
              stage: "Muxing file...",
              speed: undefined,
              eta: undefined,
            });
          }
        } else if (typeLower === "error") {
          stderrBuffer += `${eventData}\n`;
        }
      });

      emitter.on("error", (err) => {
        reject(err);
      });

      emitter.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            new Error(
              stderrBuffer.trim() || `yt-dlp exited with code ${code}`,
            ),
          );
        }
      });
    });
  }

  async startDownloadJob(
    url: string,
    options: {
      formatId?: string;
      audioFormatId?: string;
      format?: string;
      quality?: string;
      container?: string;
      audioFormat?: string;
      startTime?: string;
      endTime?: string;
      subLang?: string;
      embedSubs?: boolean;
      suffix?: string;
    },
    jobId: string,
    onUpdate: (patch: Partial<JobProgressEvent>, filePath?: string) => void,
  ): Promise<void> {
    await this.ensureYtDlpExists();
    const normalizedUrl = this.normalizeUrl(url);
    let infoJsonPath: string | null = null;

    try {
      onUpdate({
        status: "downloading",
        percent: 2,
        stage: "Resolving streams...",
      });

      const firstAttempt = await this.buildDownloadArgs(
        normalizedUrl,
        jobId,
        options,
        true,
      );
      let suffix = firstAttempt.suffix;
      infoJsonPath = firstAttempt.infoJsonPath;

      try {
        await this.runDownloadProcess(firstAttempt.args, onUpdate);
      } catch (firstErr) {
        if (!infoJsonPath) throw firstErr;
        // Cached stream URLs may have expired; invalidate and retry fresh
        this.rawInfoCache.delete(this.getCacheKey(normalizedUrl));
        await fsp.unlink(infoJsonPath).catch(() => {});
        infoJsonPath = null;
        await this.cleanupJobFiles(jobId);

        onUpdate({
          status: "downloading",
          percent: 3,
          stage: "Refreshing stream links...",
        });

        const fallback = await this.buildDownloadArgs(
          normalizedUrl,
          jobId,
          options,
          false,
        );
        suffix = fallback.suffix;
        await this.runDownloadProcess(fallback.args, onUpdate);
      }

      onUpdate({
        status: "converting",
        percent: 97,
        stage: "Finalizing file...",
      });

      const { filePath, filename, sizeBytes } =
        await this.resolveCompletedJobFile(jobId, suffix);

      onUpdate(
        {
          status: "ready",
          percent: 100,
          stage: "Ready to save",
          filename,
          sizeBytes,
          downloadUrl: `/api/video/jobs/${jobId}/file`,
          speed: undefined,
          eta: undefined,
        },
        filePath,
      );
    } catch (error) {
      void this.cleanupJobFiles(jobId);
      const message =
        error instanceof Error ? error.message : "Failed to download video";
      onUpdate({
        status: "error",
        percent: 0,
        stage: "Download failed",
        error: message,
      });
    } finally {
      if (infoJsonPath) {
        void fsp.unlink(infoJsonPath).catch(() => {});
      }
    }
  }

  async downloadVideo(
    url: string,
    options?: {
      formatId?: string;
      audioFormatId?: string;
      format?: string;
      quality?: string;
      container?: string;
      audioFormat?: string;
      startTime?: string;
      endTime?: string;
      subLang?: string;
      embedSubs?: boolean;
      suffix?: string;
    },
  ): Promise<{ filePath: string; filename: string }> {
    await this.ensureYtDlpExists();

    const normalizedUrl = this.normalizeUrl(url);
    const jobId = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    let infoJsonPath: string | null = null;

    try {
      const firstAttempt = await this.buildDownloadArgs(
        normalizedUrl,
        jobId,
        options,
        true,
      );
      let suffix = firstAttempt.suffix;
      infoJsonPath = firstAttempt.infoJsonPath;

      console.log("Starting download job:", jobId);
      try {
        await this.ytDlp.execPromise(firstAttempt.args);
      } catch (firstErr) {
        if (!infoJsonPath) throw firstErr;
        this.rawInfoCache.delete(this.getCacheKey(normalizedUrl));
        await fsp.unlink(infoJsonPath).catch(() => {});
        infoJsonPath = null;
        await this.cleanupJobFiles(jobId);

        const fallback = await this.buildDownloadArgs(
          normalizedUrl,
          jobId,
          options,
          false,
        );
        suffix = fallback.suffix;
        await this.ytDlp.execPromise(fallback.args);
      }

      const { filePath, filename } = await this.resolveCompletedJobFile(
        jobId,
        suffix,
      );
      return { filePath, filename };
    } catch (error) {
      void this.cleanupJobFiles(jobId);
      console.error("Download error:", error);
      throw new Error(
        `Failed to download video: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      if (infoJsonPath) {
        void fsp.unlink(infoJsonPath).catch(() => {});
      }
    }
  }

  async downloadSubtitles(
    url: string,
    lang: string,
    subFormat: string = "srt",
  ): Promise<{ filePath: string; filename: string }> {
    await this.ensureYtDlpExists();

    const normalizedUrl = this.normalizeUrl(url);
    const fmt = subFormat.toLowerCase();

    if (!this.isValidSubLang(lang)) {
      throw new Error("Invalid subtitle language code");
    }
    if (!ALLOWED_SUB_FORMATS.has(fmt)) {
      throw new Error("Unsupported subtitle format (use srt or vtt)");
    }

    const jobId = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const outputTemplate = path.join(
      this.downloadsDir,
      `${jobId}_%(title).120B.%(ext)s`,
    );
    let infoJsonPath: string | null = null;

    const buildSubArgs = (useInfoPath: string | null): string[] => {
      const base = [
        "--skip-download",
        "--write-subs",
        "--write-auto-subs",
        "--sub-langs",
        lang,
        "--convert-subs",
        fmt,
        "--no-playlist",
        "--no-warnings",
        "--restrict-filenames",
        "--socket-timeout",
        "15",
        "--js-runtimes",
        "node",
        "--output",
        outputTemplate,
      ];
      if (useInfoPath) {
        base.push("--load-info-json", useInfoPath);
      } else {
        base.push(
          "--extractor-args",
          "youtube:skip=hls,dash",
          "--",
          normalizedUrl,
        );
      }
      return base;
    };

    try {
      const cachedRaw = this.getCachedRawInfo(this.getCacheKey(normalizedUrl));
      if (cachedRaw) {
        infoJsonPath = path.join(this.downloadsDir, `${jobId}.info.json`);
        await fsp.writeFile(infoJsonPath, cachedRaw, "utf8");
      }

      try {
        await this.ytDlp.execPromise(buildSubArgs(infoJsonPath));
      } catch (firstErr) {
        if (!infoJsonPath) throw firstErr;
        await fsp.unlink(infoJsonPath).catch(() => {});
        infoJsonPath = null;
        await this.ytDlp.execPromise(buildSubArgs(null));
      }

      const dirEntries = await fsp.readdir(this.downloadsDir);
      const match = dirEntries.find(
        (name) => name.startsWith(`${jobId}_`) && name.endsWith(`.${fmt}`),
      );

      if (!match) {
        throw new Error(`No ${lang} subtitles available for this video`);
      }

      const fullPath = path.join(this.downloadsDir, match);
      const cleanName = match.slice(jobId.length + 1).replace(/_/g, " ");
      return { filePath: fullPath, filename: cleanName };
    } catch (error) {
      void this.cleanupJobFiles(jobId);
      throw new Error(
        `Failed to download subtitles: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      if (infoJsonPath) {
        void fsp.unlink(infoJsonPath).catch(() => {});
      }
    }
  }

  private async cleanupJobFiles(jobId: string): Promise<void> {
    try {
      const entries = await fsp.readdir(this.downloadsDir).catch(() => []);
      await Promise.all(
        entries
          .filter(
            (name) =>
              name.startsWith(`${jobId}_`) || name === `${jobId}.info.json`,
          )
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
    if (!url || url.length > 500) return false;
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
