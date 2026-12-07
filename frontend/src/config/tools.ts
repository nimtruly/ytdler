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

export const YOUTUBE_TOOLS: ToolDefinition[] = [
  {
    slug: "youtube-video-downloader",
    name: "Video Downloader",
    shortTitle: "Video",
    tag: "MP4",
    preset: "video",
    headlinePrefix: "YouTube Video",
    headlineHighlight: "Downloader",
    description:
      "Save public YouTube videos in 1080p, 1440p, 4K, or 8K with muxed audio in MP4, MKV, or WebM.",
    steps: [
      {
        title: "Paste a YouTube link",
        detail: "Copy any youtube.com or youtu.be video URL and paste it above.",
      },
      {
        title: "Choose resolution and container",
        detail: "Pick up to 8K quality and choose MP4, MKV, or WebM.",
      },
      {
        title: "Download directly",
        detail: "Click Download to save the muxed video to your device.",
      },
    ],
    faqs: [
      {
        q: "Which video resolutions are supported?",
        a: "YTDLER reads every stream YouTube provides for a video, from 144p up to 4K and 8K when available.",
      },
      {
        q: "Do high-resolution downloads include audio?",
        a: "Yes. YTDLER automatically muxes the highest-quality video and audio streams into a single file.",
      },
    ],
  },
  {
    slug: "youtube-to-mp3",
    name: "YouTube to MP3",
    shortTitle: "Audio",
    tag: "MP3",
    preset: "audio",
    headlinePrefix: "YouTube to",
    headlineHighlight: "MP3 & Audio",
    description:
      "Extract clean audio tracks from public YouTube videos and Music links in 320 kbps MP3, M4A, Opus, or WAV.",
    steps: [
      {
        title: "Paste a video or Music link",
        detail: "Supports standard YouTube videos and music.youtube.com tracks.",
      },
      {
        title: "Select bitrate and format",
        detail: "Choose 320 kbps or 128 kbps and pick MP3, M4A, Opus, or WAV.",
      },
      {
        title: "Save the audio file",
        detail: "Your extracted audio downloads straight to your device.",
      },
    ],
    faqs: [
      {
        q: "What audio formats can I export?",
        a: "You can export MP3, M4A, Opus, or uncompressed WAV audio.",
      },
      {
        q: "What bitrate does MP3 export use?",
        a: "High quality mode targets 320 kbps, and Standard mode targets 128 kbps.",
      },
    ],
  },
  {
    slug: "youtube-shorts-downloader",
    name: "Shorts Downloader",
    shortTitle: "Shorts",
    tag: "SHORTS",
    preset: "video",
    headlinePrefix: "YouTube Shorts",
    headlineHighlight: "Downloader",
    description:
      "Download vertical YouTube Shorts in original HD quality with audio, no watermark, and no login required.",
    steps: [
      {
        title: "Copy the Shorts link",
        detail: "Tap Share on any YouTube Short and copy its /shorts/ link.",
      },
      {
        title: "Inspect streams",
        detail: "Paste the link above to load the original vertical video.",
      },
      {
        title: "Save MP4",
        detail: "Download the Short in full quality to your phone or desktop.",
      },
    ],
    faqs: [
      {
        q: "Are Shorts saved without watermarks?",
        a: "Yes. YTDLER downloads the clean source stream directly without adding overlays.",
      },
      {
        q: "Does it work on mobile browsers?",
        a: "Yes. Paste any Shorts URL on iOS Safari or Android Chrome to download directly.",
      },
    ],
  },
  {
    slug: "youtube-clip-trimmer",
    name: "Clip Trimmer",
    shortTitle: "Clip",
    tag: "CUT",
    preset: "clip",
    headlinePrefix: "YouTube Clip",
    headlineHighlight: "Trimmer",
    description:
      "Cut and download an exact start-to-end timestamp range from any YouTube video without downloading the full file.",
    steps: [
      {
        title: "Load the video",
        detail: "Paste a YouTube link to open the interactive Clip Timeline.",
      },
      {
        title: "Set In and Out timestamps",
        detail: "Drag the range sliders, pick 30s/1m presets, or type MM:SS.",
      },
      {
        title: "Export your trimmed clip",
        detail: "Only the selected segment is cut and saved to your device.",
      },
    ],
    faqs: [
      {
        q: "Can I trim both video and audio clips?",
        a: "Yes. Switch between Video and Audio in the Export panel while keeping your clip range active.",
      },
      {
        q: "What timestamp format should I enter?",
        a: "Use MM:SS or HH:MM:SS, or simply drag the timeline sliders.",
      },
    ],
  },
  {
    slug: "youtube-subtitle-downloader",
    name: "Subtitle Downloader",
    shortTitle: "Captions",
    tag: "SRT",
    preset: "captions",
    headlinePrefix: "YouTube Subtitle",
    headlineHighlight: "Downloader",
    description:
      "Extract YouTube closed captions and auto-generated subtitles as clean .SRT or .VTT files, or embed them into video.",
    steps: [
      {
        title: "Paste a video link",
        detail: "YTDLER detects all available manual and auto-generated tracks.",
      },
      {
        title: "Pick a language",
        detail: "Select your preferred caption language from the dropdown.",
      },
      {
        title: "Export .SRT or .VTT",
        detail: "Download the transcript file or embed subtitles into MP4/MKV.",
      },
    ],
    faqs: [
      {
        q: "Are auto-generated captions supported?",
        a: "Yes. Both creator-uploaded subtitles and YouTube auto-captions appear in the selector.",
      },
      {
        q: "Which subtitle file formats are available?",
        a: "You can download captions as SubRip (.SRT) or WebVTT (.VTT).",
      },
    ],
  },
  {
    slug: "youtube-thumbnail-downloader",
    name: "Thumbnail Downloader",
    shortTitle: "Thumbnail",
    tag: "JPG",
    preset: "thumbnail",
    headlinePrefix: "YouTube Thumbnail",
    headlineHighlight: "Downloader",
    description:
      "Grab the highest-resolution YouTube video cover image (maxresdefault 1280x720 JPG) in one click.",
    steps: [
      {
        title: "Paste any YouTube URL",
        detail: "Works with standard watch links, Shorts, and youtu.be URLs.",
      },
      {
        title: "Automatic HD lookup",
        detail: "YTDLER checks maxresdefault, sddefault, and hqdefault covers.",
      },
      {
        title: "Save JPG cover",
        detail: "Downloads the full-resolution JPG thumbnail immediately.",
      },
    ],
    faqs: [
      {
        q: "What resolution is the downloaded thumbnail?",
        a: "YTDLER fetches 1280x720 (maxresdefault) whenever available, falling back to SD/HQ.",
      },
      {
        q: "Can I also download the video afterward?",
        a: "Yes. The full video and audio export panel stays open right beside the preview.",
      },
    ],
  },
  {
    slug: "youtube-batch-downloader",
    name: "Batch Downloader",
    shortTitle: "Batch",
    tag: "BATCH",
    preset: "batch",
    headlinePrefix: "YouTube Batch",
    headlineHighlight: "Downloader",
    description:
      "Paste up to 10 YouTube links at once, inspect metadata in parallel, and download every video or MP3 with shared settings.",
    steps: [
      {
        title: "Paste multiple URLs",
        detail: "Add up to 10 YouTube links, one per line, or use Paste.",
      },
      {
        title: "Choose shared format",
        detail: "Set Video or Audio quality for the entire queue.",
      },
      {
        title: "Download individually or all at once",
        detail: "Click Download All or inspect any item in full detail.",
      },
    ],
    faqs: [
      {
        q: "How many URLs can I queue at once?",
        a: "You can add up to 10 unique YouTube links per batch.",
      },
      {
        q: "Can I customize one video differently?",
        a: "Yes. Click Open on any queued video to open its individual Clip Timeline and stream list.",
      },
    ],
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return YOUTUBE_TOOLS.find((t) => t.slug === slug);
}
