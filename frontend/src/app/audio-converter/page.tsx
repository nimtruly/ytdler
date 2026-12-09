import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "Online Audio & MP3 Converter (320kbps, M4A, Opus, WAV) - YTDLER",
  description:
    "Extract clean audio tracks from public videos in 320 kbps MP3, native M4A, Opus, or WAV with custom bitrate selection.",
};

export default function AudioConverterPage() {
  return <ToolPageWorkspace slug="audio-converter" />;
}
