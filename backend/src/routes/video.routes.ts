import { Router } from "express";
import { VideoController } from "../controllers/video.controller";
import {
  createDownloadConcurrencyGuard,
  createIpRateLimiter,
} from "../middleware/rateLimit";

const router = Router();
const videoController = new VideoController();

const infoLimiter = createIpRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  bucket: "info",
});

const downloadLimiter = createIpRateLimiter({
  windowMs: 60_000,
  maxRequests: 8,
  bucket: "download",
});

const downloadConcurrency = createDownloadConcurrencyGuard({
  maxPerIp: 2,
  maxGlobal: 6,
});

const subtitlesLimiter = createIpRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  bucket: "subtitles",
});

const thumbnailLimiter = createIpRateLimiter({
  windowMs: 60_000,
  maxRequests: 40,
  bucket: "thumbnail",
});

// Get video information
router.get("/info", infoLimiter, videoController.getVideoInfo);

// Download video or audio
router.post(
  "/download",
  downloadLimiter,
  downloadConcurrency,
  videoController.downloadVideo,
);
router.get(
  "/download",
  downloadLimiter,
  downloadConcurrency,
  videoController.downloadVideo,
);

// Job-based download with real-time SSE progress
router.post(
  "/jobs",
  downloadLimiter,
  downloadConcurrency,
  videoController.createDownloadJob,
);
router.get("/jobs/:jobId/events", videoController.streamJobEvents);
router.get("/jobs/:jobId/file", videoController.downloadJobFile);
router.head("/jobs/:jobId/file", videoController.downloadJobFile);

// Download subtitles (SRT / VTT)
router.get("/subtitles", subtitlesLimiter, videoController.downloadSubtitles);

// Download HD thumbnail image
router.get("/thumbnail", thumbnailLimiter, videoController.downloadThumbnail);

export default router;
