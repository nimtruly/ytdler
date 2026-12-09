import { Router } from "express";
import { VideoController } from "../controllers/video.controller";

const router = Router();
const videoController = new VideoController();

// Get video information
router.get("/info", videoController.getVideoInfo);

// Download video or audio
router.post("/download", videoController.downloadVideo);
router.get("/download", videoController.downloadVideo);

// Download subtitles (SRT / VTT)
router.get("/subtitles", videoController.downloadSubtitles);

// Download HD thumbnail image
router.get("/thumbnail", videoController.downloadThumbnail);

export default router;
