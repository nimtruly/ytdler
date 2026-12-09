export type ToolPreset = "video" | "audio" | "clip" | "captions" | "thumbnail" | "batch";

export interface ToolDefinition {
  slug: string;
  name: string;
  shortTitle: string;
  tag: string;
  preset: ToolPreset;
  headlinePrefix: string;
  headlineHighlight: string;
  description: string;
  steps: { title: string; detail: string }[];
  faqs: { q: string; a: string }[];
}

export const MEDIA_TOOLS: ToolDefinition[] = [
  {
    slug: "video-downloader",
    name: "Video Downloader",
    shortTitle: "Video",
    tag: "MP4",
    preset: "video",
    headlinePrefix: "Online Video",
    headlineHighlight: "Downloader",
    description:
      "Save public videos in 1080p, 1440p, 4K, or 8K with Video + Audio and custom bitrate controls in MP4, MKV, or WebM.",
    steps: [
      {
        title: "Paste a public video link",
        detail: "Copy any supported public video URL and paste it into the field above.",
      },
      {
        title: "Pick resolution, bitrate, and container",
        detail: "Choose up to 8K quality, toggle custom bitrates, and select MP4, MKV, or WebM.",
      },
      {
        title: "Save directly to your device",
        detail: "Track live progress and download the finished file with zero watermarks.",
      },
    ],
    faqs: [
      {
        q: "Which video resolutions are supported?",
        a: "YTDLER inspects every stream available from the source, from 144p up to 4K and 8K when offered.",
      },
      {
        q: "Do high-resolution downloads include audio?",
        a: "Yes. YTDLER automatically combines the chosen video and audio streams into a single ready-to-play file.",
      },
    ],
  },
  {
    slug: "audio-converter",
    name: "Audio & MP3 Converter",
    shortTitle: "Audio",
    tag: "MP3",
    preset: "audio",
    headlinePrefix: "Online Audio &",
    headlineHighlight: "MP3 Converter",
    description:
      "Extract clean audio tracks from public videos and music links in 320 kbps MP3, native M4A, Opus, or uncompressed WAV.",
    steps: [
      {
        title: "Paste a video or music link",
        detail: "Works with standard public videos and music track links.",
      },
      {
        title: "Choose format and bitrate",
        detail: "Pick MP3, M4A, Opus, or WAV and optionally select an exact source bitrate.",
      },
      {
        title: "Download your audio file",
        detail: "Your audio track is extracted and saved straight to your device.",
      },
    ],
    faqs: [
      {
        q: "What audio formats can I export?",
        a: "You can export MP3, native M4A (AAC), native Opus, or uncompressed WAV audio.",
      },
      {
        q: "Can I choose the exact audio bitrate?",
        a: "Yes. Toggle Custom bitrate in the Export panel to pick any available source audio stream.",
      },
    ],
  },
  {
    slug: "shorts-downloader",
    name: "Short Video Downloader",
    shortTitle: "Shorts",
    tag: "SHORT",
    preset: "video",
    headlinePrefix: "Short Video",
    headlineHighlight: "Downloader",
    description:
      "Save vertical short-form videos in original HD quality with crisp audio, no watermark, and no account required.",
    steps: [
      {
        title: "Copy the short video link",
        detail: "Tap Share on any public short video and copy its link.",
      },
      {
        title: "Load available streams",
        detail: "Paste the link above to inspect the original vertical HD stream.",
      },
      {
        title: "Save to phone or desktop",
        detail: "Download the clean MP4 file straight to your device.",
      },
    ],
    faqs: [
      {
        q: "Are vertical videos saved without watermarks?",
        a: "Yes. YTDLER saves the clean source stream directly without adding overlays or logos.",
      },
      {
        q: "Does it work on mobile browsers?",
        a: "Yes. Paste any short video URL in iOS Safari or Android Chrome to save directly.",
      },
    ],
  },
  {
    slug: "clip-trimmer",
    name: "Video Clip Trimmer",
    shortTitle: "Clip",
    tag: "CUT",
    preset: "clip",
    headlinePrefix: "Online Clip",
    headlineHighlight: "Trimmer",
    description:
      "Cut and save an exact start-to-end timestamp range from any public video without waiting for the entire file.",
    steps: [
      {
        title: "Load the video link",
        detail: "Paste a public video URL to open the interactive Clip Timeline.",
      },
      {
        title: "Set In and Out points",
        detail: "Drag the range handles, tap 30s or 1m presets, or type MM:SS timestamps.",
      },
      {
        title: "Export your trimmed segment",
        detail: "Only the chosen slice is cut with fast keyframe stream-copy and saved.",
      },
    ],
    faqs: [
      {
        q: "Can I trim both video and audio clips?",
        a: "Yes. Switch between Video and Audio in the Export panel while keeping your clip range active.",
      },
      {
        q: "What timestamp format should I enter?",
        a: "Use MM:SS or HH:MM:SS, or drag the interactive timeline sliders.",
      },
    ],
  },
  {
    slug: "subtitle-downloader",
    name: "Subtitle & Caption Saver",
    shortTitle: "Captions",
    tag: "SRT",
    preset: "captions",
    headlinePrefix: "Subtitle &",
    headlineHighlight: "Caption Saver",
    description:
      "Extract closed captions and auto-generated subtitles as clean .SRT or .VTT files, or embed them directly into video.",
    steps: [
      {
        title: "Paste a video link",
        detail: "YTDLER detects every available manual and auto-generated caption track.",
      },
      {
        title: "Select a language",
        detail: "Choose your preferred subtitle language from the dropdown.",
      },
      {
        title: "Export .SRT or .VTT",
        detail: "Download the standalone caption file or embed subtitles into MP4 or MKV.",
      },
    ],
    faqs: [
      {
        q: "Are auto-generated captions supported?",
        a: "Yes. Both creator-uploaded subtitles and automatic caption tracks appear in the selector.",
      },
      {
        q: "Which subtitle formats can I save?",
        a: "You can save captions as SubRip (.SRT) or WebVTT (.VTT).",
      },
    ],
  },
  {
    slug: "thumbnail-downloader",
    name: "HD Thumbnail Saver",
    shortTitle: "Thumbnail",
    tag: "JPG",
    preset: "thumbnail",
    headlinePrefix: "HD Thumbnail",
    headlineHighlight: "Saver",
    description:
      "Grab the highest-resolution cover image (1280x720 HD JPG) from any public video link in one click.",
    steps: [
      {
        title: "Paste any public video URL",
        detail: "Works with standard video links, short videos, and shortened URLs.",
      },
      {
        title: "Automatic HD lookup",
        detail: "YTDLER resolves the highest-resolution cover available automatically.",
      },
      {
        title: "Save full-size JPG",
        detail: "Downloads the clean HD cover image straight to your device.",
      },
    ],
    faqs: [
      {
        q: "What resolution is the downloaded cover?",
        a: "YTDLER fetches 1280x720 HD covers whenever available, falling back to the next highest size.",
      },
      {
        q: "Can I still download the video afterward?",
        a: "Yes. The full video and audio Export panel stays open right beside the preview.",
      },
    ],
  },
  {
    slug: "batch-downloader",
    name: "Batch Link Downloader",
    shortTitle: "Batch",
    tag: "BATCH",
    preset: "batch",
    headlinePrefix: "Batch Video",
    headlineHighlight: "Downloader",
    description:
      "Paste up to 10 public video links at once, fetch metadata in parallel, and export every video or audio file with shared settings.",
    steps: [
      {
        title: "Paste multiple links",
        detail: "Add up to 10 public video URLs, one per line, or use Paste.",
      },
      {
        title: "Pick shared format settings",
        detail: "Set Video or Audio quality once for the entire queue.",
      },
      {
        title: "Download individually or together",
        detail: "Download items one by one or open any link for custom bitrate and trimming.",
      },
    ],
    faqs: [
      {
        q: "How many URLs can I queue at once?",
        a: "You can queue up to 10 unique public video links per batch.",
      },
      {
        q: "Can I customize one video differently?",
        a: "Yes. Click Open on any queued video to adjust its Clip Timeline, bitrate, or captions.",
      },
    ],
  },
];

// Alias kept for backwards compatibility with existing component imports
export const YOUTUBE_TOOLS = MEDIA_TOOLS;

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return MEDIA_TOOLS.find((t) => t.slug === slug);
}
