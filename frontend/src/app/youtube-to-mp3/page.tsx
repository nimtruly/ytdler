import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube to MP3 & Audio Extractor (320kbps) - YTDLER",
  description:
    "Convert and download YouTube videos and Music tracks to MP3, M4A, Opus, or WAV audio.",
};

export default function YouTubeToMp3Page() {
  return <ToolPageWorkspace slug="youtube-to-mp3" />;
}
