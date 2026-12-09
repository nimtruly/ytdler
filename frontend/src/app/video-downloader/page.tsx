import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "Online Video Downloader (MP4, MKV, 4K, 8K) - YTDLER",
  description:
    "Save public videos in 1080p, 1440p, 4K, or 8K with Video + Audio and custom bitrate controls in MP4, MKV, or WebM.",
};

export default function VideoDownloaderPage() {
  return <ToolPageWorkspace slug="video-downloader" />;
}
