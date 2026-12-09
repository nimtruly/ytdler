import { Request, Response } from "express";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import zlib from "zlib";
import { promisify } from "util";
import { YouTubeService } from "../services/youtube.service";
import { downloadJobManager } from "../services/job.manager";
import { ErrorResponse } from "../types/video.types";

const gzipAsync = promisify(zlib.gzip);
const brotliAsync = promisify(zlib.brotliCompress);
const STREAM_HIGH_WATER_MARK = 1024 * 1024; // 1 MB chunks for faster streaming
const MAX_URL_LENGTH = 500;
const isProd = process.env.NODE_ENV === "production";
const ENCODED_INFO_CACHE_MAX = 100;
const ENCODED_INFO_TTL_MS = 5 * 60 * 1000;
const THUMB_CACHE_MAX = 30;
const THUMB_CACHE_TTL_MS = 15 * 60 * 1000;

interface EncodedInfoEntry {
  json: Buffer;
  br: Buffer;
  gz: Buffer;
  etag: string;
  expiresAt: number;
}

interface CachedThumbEntry {
  buffer: Buffer;
  etag: string;
  contentType: string;
  expiresAt: number;
}

function sanitizeErrorDetails(error: unknown): string | undefined {
  if (isProd) return undefined;
  return error instanceof Error ? error.message : "Unknown error";
}

const MIME_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".opus": "audio/opus",
  ".wav": "audio/wav",
  ".srt": "application/x-subrip; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
};

function buildContentDisposition(filename: string): string {
  const asciiFallback = filename
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\]/g, "_");
  const utf8Encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${utf8Encoded}`;
}

export class VideoController {
  private youtubeService: YouTubeService;
  private encodedInfoCache = new Map<string, EncodedInfoEntry>();
  private thumbCache = new Map<string, CachedThumbEntry>();

  constructor() {
    this.youtubeService = new YouTubeService();
  }

  private async streamAndCleanupFile(
    res: Response,
    filePath: string,
    filename: string,
  ): Promise<void> {
    let cleanedUp = false;
    const cleanupFile = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      fs.unlink(filePath, (err) => {
        if (err && err.code !== "ENOENT") {
          console.error("Error deleting temporary file:", err);
        }
      });
    };

    const stat = await fsp.stat(filePath).catch(() => null);
    if (!stat || !stat.isFile()) {
      cleanupFile();
      throw new Error("File was downloaded but no longer exists");
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    res.setHeader("Content-Disposition", buildContentDisposition(filename));
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", stat.size);
    res.setHeader("X-Content-Type-Options", "nosniff");

    const fileStream = fs.createReadStream(filePath, {
      highWaterMark: STREAM_HIGH_WATER_MARK,
    });

    res.on("close", () => {
      if (!fileStream.destroyed) {
        fileStream.destroy();
      }
      cleanupFile();
    });

    fileStream.on("close", cleanupFile);

    fileStream.on("error", (err) => {
      console.error("Error streaming file:", err);
      cleanupFile();
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to stream file",
          details: err.message,
        } as ErrorResponse);
      } else {
        res.end();
      }
    });

    fileStream.pipe(res);
  }

  private async streamRetainedFile(
    req: Request,
    res: Response,
    filePath: string,
    filename: string,
    jobId?: string,
  ): Promise<void> {
    const stat = await fsp.stat(filePath).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new Error("Prepared file is no longer available");
    }

    const totalSize = stat.size;
    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    res.setHeader("Content-Disposition", buildContentDisposition(filename));
    res.setHeader("Content-Type", contentType);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=900, immutable");
    if (jobId) {
      const etag = `"${jobId}-${totalSize}"`;
      res.setHeader("ETag", etag);
      if (
        !req.headers.range &&
        typeof req.headers["if-none-match"] === "string" &&
        req.headers["if-none-match"].includes(etag)
      ) {
        res.status(304).end();
        return;
      }
    }

    const rangeHeader = req.headers.range;
    let start = 0;
    let end = totalSize - 1;
    let isPartial = false;

    if (typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
      const firstRange = rangeHeader.slice(6).split(",")[0]?.trim() || "";
      const [rawStart, rawEnd] = firstRange.split("-");
      if (rawStart === "" && rawEnd) {
        const suffixLen = Number(rawEnd);
        if (!Number.isInteger(suffixLen) || suffixLen <= 0) {
          res.setHeader("Content-Range", `bytes */${totalSize}`);
          res.status(416).end();
          return;
        }
        start = Math.max(0, totalSize - suffixLen);
        end = totalSize - 1;
      } else {
        start = Number(rawStart);
        end = rawEnd ? Number(rawEnd) : totalSize - 1;
        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end) ||
          start < 0 ||
          end < start ||
          start >= totalSize
        ) {
          res.setHeader("Content-Range", `bytes */${totalSize}`);
          res.status(416).end();
          return;
        }
        end = Math.min(end, totalSize - 1);
      }
      isPartial = true;
    }

    const chunkSize = Math.max(0, end - start + 1);
    res.setHeader("Content-Length", chunkSize);
    if (isPartial) {
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${totalSize}`);
    }

    if (req.method === "HEAD") {
      res.end();
      return;
    }

    const fileStream = fs.createReadStream(filePath, {
      start,
      end,
      highWaterMark: STREAM_HIGH_WATER_MARK,
    });

    res.on("close", () => {
      if (!fileStream.destroyed) {
        fileStream.destroy();
      }
    });

    fileStream.on("error", (err) => {
      console.error("Error streaming job file:", err);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to stream file",
          details: sanitizeErrorDetails(err),
        } as ErrorResponse);
      } else {
        res.end();
      }
    });

    fileStream.pipe(res);
  }

  getVideoInfo = async (req: Request, res: Response): Promise<void> => {
    try {
      const { url } = req.query;

      if (!url || typeof url !== "string") {
        res.status(400).json({
          error: "URL parameter is required",
        } as ErrorResponse);
        return;
      }

      if (url.length > MAX_URL_LENGTH) {
        res.status(400).json({
          error: "URL exceeds maximum allowed length",
        } as ErrorResponse);
        return;
      }

      if (!this.youtubeService.validateUrl(url)) {
        res.status(400).json({
          error: "Invalid YouTube URL",
        } as ErrorResponse);
        return;
      }

      const videoInfo = await this.youtubeService.getVideoInfo(url);
      const cacheKey = videoInfo.id || url;
      const now = Date.now();
      let encoded = this.encodedInfoCache.get(cacheKey);
      if (!encoded || now > encoded.expiresAt) {
        const json = Buffer.from(JSON.stringify(videoInfo));
        const [br, gz] = await Promise.all([
          brotliAsync(json, {
            params: {
              [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
              [zlib.constants.BROTLI_PARAM_MODE]:
                zlib.constants.BROTLI_MODE_TEXT,
            },
          }),
          gzipAsync(json, { level: 9 }),
        ]);
        const hash = crypto
          .createHash("sha256")
          .update(json)
          .digest("base64url")
          .slice(0, 12);
        encoded = {
          json,
          br,
          gz,
          etag: `W/"${hash}"`,
          expiresAt: now + ENCODED_INFO_TTL_MS,
        };
        if (this.encodedInfoCache.size >= ENCODED_INFO_CACHE_MAX) {
          const oldest = this.encodedInfoCache.keys().next().value;
          if (oldest) this.encodedInfoCache.delete(oldest);
        }
        this.encodedInfoCache.set(cacheKey, encoded);
      }

      res.setHeader(
        "Cache-Control",
        "public, max-age=300, stale-while-revalidate=60",
      );
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("ETag", encoded.etag);

      const ifNoneMatch = req.headers["if-none-match"];
      if (
        typeof ifNoneMatch === "string" &&
        ifNoneMatch.includes(encoded.etag)
      ) {
        res.status(304).end();
        return;
      }

      const acceptEncoding = String(req.headers["accept-encoding"] || "");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      if (encoded.json.byteLength >= 512) {
        if (acceptEncoding.includes("br")) {
          res.setHeader("Content-Encoding", "br");
          res.setHeader("Content-Length", encoded.br.byteLength);
          res.end(encoded.br);
          return;
        }
        if (acceptEncoding.includes("gzip")) {
          res.setHeader("Content-Encoding", "gzip");
          res.setHeader("Content-Length", encoded.gz.byteLength);
          res.end(encoded.gz);
          return;
        }
      }

      res.setHeader("Content-Length", encoded.json.byteLength);
      res.end(encoded.json);
    } catch (error) {
      console.error("Error fetching video info:", error);
      res.status(500).json({
        error: "Failed to fetch video information",
        details: sanitizeErrorDetails(error),
      } as ErrorResponse);
    }
  };

  downloadVideo = async (req: Request, res: Response): Promise<void> => {
    try {
      const url = (req.body?.url || req.query.url) as string | undefined;
      const formatId = (req.body?.formatId || req.query.formatId) as
        | string
        | undefined;
      const audioFormatId = (req.body?.audioFormatId ||
        req.query.audioFormatId) as string | undefined;
      const format = (req.body?.format || req.query.format) as
        | string
        | undefined;
      const quality = (req.body?.quality || req.query.quality) as
        | string
        | undefined;
      const container = (req.body?.container || req.query.container) as
        | string
        | undefined;
      const audioFormat = (req.body?.audioFormat || req.query.audioFormat) as
        | string
        | undefined;
      const startTime = (req.body?.startTime || req.query.startTime) as
        | string
        | undefined;
      const endTime = (req.body?.endTime || req.query.endTime) as
        | string
        | undefined;
      const subLang = (req.body?.subLang || req.query.subLang) as
        | string
        | undefined;
      const embedSubsRaw = req.body?.embedSubs ?? req.query.embedSubs;
      const embedSubs = embedSubsRaw === true || embedSubsRaw === "true";
      const suffix = (req.body?.suffix || req.query.suffix) as
        | string
        | undefined;

      if (!url || typeof url !== "string") {
        res.status(400).json({
          error: "URL is required",
        } as ErrorResponse);
        return;
      }

      if (url.length > MAX_URL_LENGTH) {
        res.status(400).json({
          error: "URL exceeds maximum allowed length",
        } as ErrorResponse);
        return;
      }

      if (!this.youtubeService.validateUrl(url)) {
        res.status(400).json({
          error: "Invalid YouTube URL",
        } as ErrorResponse);
        return;
      }

      console.log("Download request for URL:", url);
      const { filePath, filename } = await this.youtubeService.downloadVideo(
        url,
        {
          formatId,
          audioFormatId,
          format,
          quality,
          container,
          audioFormat,
          startTime,
          endTime,
          subLang,
          embedSubs,
          suffix,
        },
      );

      await this.streamAndCleanupFile(res, filePath, filename);
    } catch (error) {
      console.error("Error downloading video:", error);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to download video",
          details: sanitizeErrorDetails(error),
        } as ErrorResponse);
      }
    }
  };

  downloadSubtitles = async (req: Request, res: Response): Promise<void> => {
    try {
      const url = req.query.url as string | undefined;
      const lang = (req.query.lang as string | undefined) || "en";
      const subFormat = (req.query.format as string | undefined) || "srt";

      if (!url || !this.youtubeService.validateUrl(url)) {
        res.status(400).json({ error: "Invalid YouTube URL" } as ErrorResponse);
        return;
      }

      const { filePath, filename } =
        await this.youtubeService.downloadSubtitles(url, lang, subFormat);
      const rawBuf = await fsp.readFile(filePath);
      void fsp.unlink(filePath).catch(() => {});

      const ext = path.extname(filename).toLowerCase();
      const contentType = MIME_TYPES[ext] || "text/plain; charset=utf-8";
      const etag = `W/"${crypto.createHash("sha256").update(rawBuf).digest("base64url").slice(0, 12)}"`;

      res.setHeader("Content-Disposition", buildContentDisposition(filename));
      res.setHeader("Content-Type", contentType);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("ETag", etag);

      const ifNoneMatch = req.headers["if-none-match"];
      if (typeof ifNoneMatch === "string" && ifNoneMatch.includes(etag)) {
        res.status(304).end();
        return;
      }

      const acceptEncoding = String(req.headers["accept-encoding"] || "");
      if (rawBuf.byteLength >= 512) {
        if (acceptEncoding.includes("br")) {
          const compressed = await brotliAsync(rawBuf, {
            params: {
              [zlib.constants.BROTLI_PARAM_QUALITY]: 7,
              [zlib.constants.BROTLI_PARAM_MODE]:
                zlib.constants.BROTLI_MODE_TEXT,
            },
          });
          res.setHeader("Content-Encoding", "br");
          res.setHeader("Content-Length", compressed.byteLength);
          res.end(compressed);
          return;
        }
        if (acceptEncoding.includes("gzip")) {
          const compressed = await gzipAsync(rawBuf, { level: 6 });
          res.setHeader("Content-Encoding", "gzip");
          res.setHeader("Content-Length", compressed.byteLength);
          res.end(compressed);
          return;
        }
      }

      res.setHeader("Content-Length", rawBuf.byteLength);
      res.end(rawBuf);
    } catch (error) {
      console.error("Error downloading subtitles:", error);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to download subtitles",
          details: sanitizeErrorDetails(error),
        } as ErrorResponse);
      }
    }
  };

  downloadThumbnail = async (req: Request, res: Response): Promise<void> => {
    try {
      const url = req.query.url as string | undefined;
      if (!url || !this.youtubeService.validateUrl(url)) {
        res.status(400).json({ error: "Invalid YouTube URL" } as ErrorResponse);
        return;
      }

      const videoId = this.youtubeService.extractVideoId(url);
      if (!videoId) {
        res
          .status(400)
          .json({ error: "Could not extract YouTube video ID" } as ErrorResponse);
        return;
      }

      const now = Date.now();
      let cached = this.thumbCache.get(videoId);
      if (!cached || now > cached.expiresAt) {
        const candidates = [
          `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
          `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        ];

        let imgResponse: globalThis.Response | null = null;
        for (const candidate of candidates) {
          const resp = await fetch(candidate, {
            signal: AbortSignal.timeout(10_000),
          });
          const contentType = resp.headers.get("content-type") || "";
          if (resp.ok && contentType.startsWith("image/")) {
            imgResponse = resp;
            break;
          }
          await resp.body?.cancel().catch(() => {});
        }

        if (!imgResponse) {
          res.status(404).json({ error: "Thumbnail not found" } as ErrorResponse);
          return;
        }

        const buffer = Buffer.from(await imgResponse.arrayBuffer());
        const etag = `"${crypto.createHash("sha256").update(buffer).digest("base64url").slice(0, 12)}"`;
        cached = {
          buffer,
          etag,
          contentType: imgResponse.headers.get("content-type") || "image/jpeg",
          expiresAt: now + THUMB_CACHE_TTL_MS,
        };
        if (this.thumbCache.size >= THUMB_CACHE_MAX) {
          const oldest = this.thumbCache.keys().next().value;
          if (oldest) this.thumbCache.delete(oldest);
        }
        this.thumbCache.set(videoId, cached);
      }

      const filename = `video-${videoId}-thumbnail.jpg`;
      res.setHeader("Content-Disposition", buildContentDisposition(filename));
      res.setHeader("Content-Type", cached.contentType);
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.setHeader("ETag", cached.etag);

      const ifNoneMatch = req.headers["if-none-match"];
      if (typeof ifNoneMatch === "string" && ifNoneMatch.includes(cached.etag)) {
        res.status(304).end();
        return;
      }

      res.setHeader("Content-Length", cached.buffer.byteLength);
      res.end(cached.buffer);
    } catch (error) {
      console.error("Error downloading thumbnail:", error);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to download thumbnail",
          details: sanitizeErrorDetails(error),
        } as ErrorResponse);
      }
    }
  };

  createDownloadJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const url = req.body?.url as string | undefined;
      if (!url || typeof url !== "string") {
        res.status(400).json({ error: "URL is required" } as ErrorResponse);
        return;
      }
      if (url.length > MAX_URL_LENGTH || !this.youtubeService.validateUrl(url)) {
        res.status(400).json({ error: "Invalid YouTube URL" } as ErrorResponse);
        return;
      }

      const options = {
        formatId: req.body?.formatId as string | undefined,
        audioFormatId: req.body?.audioFormatId as string | undefined,
        format: req.body?.format as string | undefined,
        quality: req.body?.quality as string | undefined,
        container: req.body?.container as string | undefined,
        audioFormat: req.body?.audioFormat as string | undefined,
        startTime: req.body?.startTime as string | undefined,
        endTime: req.body?.endTime as string | undefined,
        subLang: req.body?.subLang as string | undefined,
        embedSubs: req.body?.embedSubs === true || req.body?.embedSubs === "true",
        suffix: req.body?.suffix as string | undefined,
      };

      const videoKey =
        this.youtubeService.extractVideoId(url) ||
        this.youtubeService.normalizeUrl(url);
      const requestKey = JSON.stringify([
        videoKey,
        options.formatId || "",
        options.audioFormatId || "",
        options.format || "video",
        options.quality || "best",
        (options.container || "").toLowerCase(),
        (options.audioFormat || "").toLowerCase(),
        (options.startTime || "").trim(),
        (options.endTime || "").trim(),
        options.embedSubs ? options.subLang || "" : "",
        options.suffix || "",
      ]);

      const reusable = downloadJobManager.findReusableJob(requestKey);
      if (reusable) {
        res.status(202).json({
          jobId: reusable.jobId,
          cached: reusable.state.status === "ready",
        });
        return;
      }

      const job = downloadJobManager.createJob(requestKey);

      void this.youtubeService.startDownloadJob(
        url,
        options,
        job.jobId,
        (patch, filePath) =>
          downloadJobManager.updateJob(job.jobId, patch, filePath),
      );

      res.status(202).json({ jobId: job.jobId, cached: false });
    } catch (error) {
      console.error("Error creating download job:", error);
      res.status(500).json({
        error: "Failed to create download job",
        details: sanitizeErrorDetails(error),
      } as ErrorResponse);
    }
  };

  streamJobEvents = (req: Request, res: Response): void => {
    const jobId = String(req.params.jobId || "");
    const job = downloadJobManager.getJob(jobId);

    if (!job) {
      res.status(404).json({ error: "Download job not found" } as ErrorResponse);
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    downloadJobManager.subscribe(jobId, res);
  };

  downloadJobFile = async (req: Request, res: Response): Promise<void> => {
    try {
      const jobId = String(req.params.jobId || "");
      const job = downloadJobManager.getJob(jobId);

      if (!job || job.state.status !== "ready" || !job.filePath || !job.state.filename) {
        res.status(404).json({
          error: "File is not ready or has expired",
        } as ErrorResponse);
        return;
      }

      await this.streamRetainedFile(
        req,
        res,
        job.filePath,
        job.state.filename,
        jobId,
      );
    } catch (error) {
      console.error("Error serving job file:", error);
      if (!res.headersSent) {
        res.status(404).json({
          error: "File is no longer available",
          details: sanitizeErrorDetails(error),
        } as ErrorResponse);
      }
    }
  };
}
