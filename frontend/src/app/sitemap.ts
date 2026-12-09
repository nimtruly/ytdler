import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3002";
  const lastModified = new Date("2026-12-09T00:00:00Z");

  const toolRoutes = [
    "/video-downloader",
    "/audio-converter",
    "/shorts-downloader",
    "/clip-trimmer",
    "/subtitle-downloader",
    "/thumbnail-downloader",
    "/batch-downloader",
  ];

  const infoRoutes = [
    "/how-to-download",
    "/supported-formats",
    "/bookmarklet",
    "/webmasters",
    "/developers",
    "/history",
    "/faq",
    "/legal",
    "/about",
    "/privacy",
    "/terms",
    "/contact",
  ];

  const routes = ["", ...toolRoutes, ...infoRoutes];

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : toolRoutes.includes(route) ? 0.9 : 0.6,
  }));
}
