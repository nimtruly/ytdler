import type { Metadata } from "next";
import { ToolPageWorkspace } from "@/components/features/ToolPageWorkspace";

export const metadata: Metadata = {
  title: "HD Thumbnail Saver (1280x720 JPG) - YTDLER",
  description:
    "Save the highest-resolution cover image (HD JPG) from any public video link in one click.",
};

export default function ThumbnailDownloaderPage() {
  return <ToolPageWorkspace slug="thumbnail-downloader" />;
}
