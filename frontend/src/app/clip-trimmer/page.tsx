import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "Online Video Clip Trimmer (Exact Timestamp Cut) - YTDLER",
  description:
    "Trim and download an exact start-to-end timestamp range from any public video using fast keyframe stream-copy.",
};

export default function ClipTrimmerPage() {
  return <ToolPageWorkspace slug="clip-trimmer" />;
}
