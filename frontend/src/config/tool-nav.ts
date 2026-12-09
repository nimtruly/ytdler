export interface ToolNavItem {
  slug: string;
  name: string;
  tag: string;
}

export const TOOL_NAV_ITEMS: ToolNavItem[] = [
  { slug: "video-downloader", name: "Video Downloader", tag: "MP4" },
  { slug: "audio-converter", name: "Audio & MP3 Converter", tag: "MP3" },
  { slug: "shorts-downloader", name: "Short Video Downloader", tag: "SHORT" },
  { slug: "clip-trimmer", name: "Video Clip Trimmer", tag: "CUT" },
  { slug: "subtitle-downloader", name: "Subtitle & Caption Saver", tag: "SRT" },
  { slug: "thumbnail-downloader", name: "HD Thumbnail Saver", tag: "JPG" },
  { slug: "batch-downloader", name: "Batch Link Downloader", tag: "BATCH" },
];
