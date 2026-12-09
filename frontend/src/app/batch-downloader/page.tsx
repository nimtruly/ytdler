import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "Batch Video Link Downloader (Up to 10 Links) - YTDLER",
  description:
    "Paste up to 10 public video links at once, inspect streams in parallel, and export video or audio with shared settings.",
};

export default function BatchDownloaderPage() {
  return <ToolPageWorkspace slug="batch-downloader" />;
}
