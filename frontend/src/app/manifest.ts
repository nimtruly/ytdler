import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YTDLER - YouTube Media Downloader",
    short_name: "YTDLER",
    description:
      "Save public YouTube videos, Shorts, audio, trimmed clips, HD thumbnails, and SRT/VTT captions.",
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
