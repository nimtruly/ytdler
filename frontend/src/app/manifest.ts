import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YTDLER - Online Video & Audio Downloader",
    short_name: "YTDLER",
    description:
      "Save public videos, short clips, audio tracks, trimmed segments, HD thumbnails, and SRT/VTT captions.",
    start_url: "/",
    display: "standalone",
    background_color: "#111110",
    theme_color: "#111110",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
