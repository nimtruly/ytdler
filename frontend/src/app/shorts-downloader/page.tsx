import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "Short Video Downloader (HD, No Watermark) - YTDLER",
  description:
    "Save vertical short-form videos in original HD quality with audio, no watermark, and no account required.",
};

export default function ShortsDownloaderPage() {
  return <ToolPageWorkspace slug="shorts-downloader" />;
}
