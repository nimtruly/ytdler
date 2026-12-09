import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "YouTube Thumbnail Downloader (HD 1280x720 JPG) - YTDLER",
  description:
    "Save the highest-resolution YouTube video thumbnail cover (maxresdefault JPG) in one click.",
};

export default function YouTubeThumbnailDownloaderPage() {
  return <ToolPageWorkspace slug="youtube-thumbnail-downloader" />;
}
