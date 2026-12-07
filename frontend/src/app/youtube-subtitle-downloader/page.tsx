import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube Subtitle & Caption Downloader (SRT, VTT) - YTDLER",
  description:
    "Download YouTube closed captions and auto-generated subtitles as .SRT or .VTT files.",
};

export default function YouTubeSubtitleDownloaderPage() {
  return <ToolPageWorkspace slug="youtube-subtitle-downloader" />;
}
