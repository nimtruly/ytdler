import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube Shorts Downloader (HD MP4, No Watermark) - YTDLER",
  description:
    "Save vertical YouTube Shorts directly to your device in original HD quality without watermarks.",
};

export default function YouTubeShortsDownloaderPage() {
  return <ToolPageWorkspace slug="youtube-shorts-downloader" />;
}
