import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube Batch Downloader (Multi-URL Queue) - YTDLER",
  description:
    "Paste up to 10 YouTube URLs at once and download videos or MP3 audio in parallel.",
};

export default function YouTubeBatchDownloaderPage() {
  return <ToolPageWorkspace slug="youtube-batch-downloader" />;
}
