import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3002";
  const lastModified = new Date("2026-12-08T00:00:00Z");

  const routes = [
    "",
    "/youtube-video-downloader",
    "/youtube-to-mp3",
    "/youtube-shorts-downloader",
    "/youtube-clip-trimmer",
    "/youtube-subtitle-downloader",
    "/youtube-thumbnail-downloader",
    "/youtube-batch-downloader",
    "/history",
    "/faq",
    "/legal",
    "/about",
    "/privacy",
    "/terms",
    "/contact",
  ];

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.startsWith("/youtube-") ? 0.9 : 0.6,
  }));
}
