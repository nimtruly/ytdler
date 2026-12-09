import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "Subtitle & Caption Saver (.SRT & .VTT) - YTDLER",
  description:
    "Download closed captions and auto-generated subtitles as clean .SRT or .VTT files, or embed them into video.",
};

export default function SubtitleDownloaderPage() {
  return <ToolPageWorkspace slug="subtitle-downloader" />;
}
