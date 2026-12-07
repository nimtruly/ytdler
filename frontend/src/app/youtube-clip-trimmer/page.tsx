import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube Clip Trimmer (Cut Start & End Timestamps) - YTDLER",
  description:
    "Trim and download an exact start-to-end clip from any YouTube video or audio track.",
};

export default function YouTubeClipTrimmerPage() {
  return <ToolPageWorkspace slug="youtube-clip-trimmer" />;
}
