import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube Video Downloader (MP4, MKV, 4K, 8K) - YTDLER",
  description:
    "Download public YouTube videos in 1080p, 1440p, 4K, or 8K with muxed audio in MP4, MKV, or WebM.",
};

export default function YouTubeVideoDownloaderPage() {
  return <ToolPageWorkspace slug="youtube-video-downloader" />;
}
