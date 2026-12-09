import express, { Application, NextFunction, Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import videoRoutes from "./routes/video.routes";
import { securityHeaders } from "./middleware/securityHeaders";
import { jsonCompressionMiddleware } from "./middleware/compression";
import path from "path";
import fs from "fs";

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3001;
const isProd = process.env.NODE_ENV === "production";

app.disable("x-powered-by");

// Trust reverse proxy headers when deployed behind Cloudflare, Render, Railway, or Nginx
const trustProxyRaw = process.env.TRUST_PROXY;
if (trustProxyRaw) {
  if (trustProxyRaw === "true") {
    app.set("trust proxy", true);
  } else {
    const hops = Number(trustProxyRaw);
    if (!Number.isNaN(hops) && hops >= 0) {
      app.set("trust proxy", hops);
    }
  }
}

// Create downloads directory if it doesn't exist
const downloadsDir = path.join(process.cwd(), "downloads");
if (!fs.existsSync(downloadsDir)) {
  fs.mkdirSync(downloadsDir, { recursive: true });
}

// Security headers & JSON compression
app.use(securityHeaders);
app.use(jsonCompressionMiddleware);

// Configure CORS (comma-separated CORS_ORIGIN or FRONTEND_URL in production)
const rawCorsOrigin = process.env.CORS_ORIGIN || process.env.FRONTEND_URL || "";
const allowedOrigins = rawCorsOrigin
  ? rawCorsOrigin.split(",").map((o) => o.trim()).filter(Boolean)
  : true;

app.use(
  cors({
    origin: allowedOrigins,
    exposedHeaders: [
      "Content-Disposition",
      "Content-Length",
      "RateLimit-Limit",
      "RateLimit-Remaining",
      "RateLimit-Reset",
      "Retry-After",
    ],
  }),
);
app.use(express.json({ limit: "64kb" }));
app.use(express.urlencoded({ extended: true, limit: "64kb" }));

// Health check for hosting platforms (Oracle, Docker, etc.)
const ytDlpBin = path.join(
  process.cwd(),
  "bin",
  process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp",
);
app.get("/health", (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
    ytDlpReady: fs.existsSync(ytDlpBin),
  });
});

// Routes
app.get("/", (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.json({
    message: "Online Video Downloader API",
    version: "1.0.0",
    endpoints: {
      health: "GET /health",
      getInfo: "GET /api/video/info?url=<youtube_url>",
      download: "GET|POST /api/video/download",
      createJob: "POST /api/video/jobs",
      jobEvents: "GET /api/video/jobs/:jobId/events",
      jobFile: "GET /api/video/jobs/:jobId/file",
      subtitles: "GET /api/video/subtitles?url=<youtube_url>&lang=en&format=srt",
      thumbnail: "GET /api/video/thumbnail?url=<youtube_url>",
    },
  });
});

app.use("/api/video", videoRoutes);

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Something went wrong!",
    ...(isProd ? {} : { details: err.message }),
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Downloads will be saved to: ${downloadsDir}`);
});

export default app;
