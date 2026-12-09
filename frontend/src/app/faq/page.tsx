import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "FAQ - YTDLER",
  description:
    "Frequently asked questions about YTDLER YouTube video downloads, MP3 extraction, clip trimming, subtitles, rate limits, and privacy.",
};

const FAQ_GROUPS = [
  {
    title: "General & Supported Links",
    items: [
      {
        q: "What YouTube links work with YTDLER?",
        a: "YTDLER supports standard youtube.com/watch?v=... links, shortened youtu.be links, YouTube Shorts (/shorts/...), embedded links, and music.youtube.com tracks. Playlist URLs automatically resolve the currently referenced video.",
      },
      {
        q: "Do I need an account or browser extension?",
        a: "No. YTDLER runs directly in your browser with no sign-up, no login, and no software installation required.",
      },
      {
        q: "Why does a download show a percentage bar before saving?",
        a: "High-resolution video streams (1080p, 1440p, 4K, 8K) store video and audio separately. YTDLER downloads both streams, combines or converts them into your chosen container (.mp4, .mkv, .mp3, etc.), and saves the finished file to your device as soon as it reaches 100%.",
      },
      {
        q: "Where do downloaded files save on my device?",
        a: "Files are saved to your browser's default Downloads folder. Once a job reaches 100%, the file save triggers automatically, and a Save file button remains available for 10 minutes in case your browser blocked or missed the automatic save.",
      },
    ],
  },
  {
    title: "Formats, Quality & Speed",
    items: [
      {
        q: "Which video resolutions and containers are supported?",
        a: "Depending on what YouTube provides for a video, you can export from 144p up to 1080p Full HD, 1440p 2K, 4K (2160p), and 8K (4320p) in MP4, MKV, or WebM containers.",
      },
      {
        q: "Which audio formats and bitrates are available?",
        a: "Audio mode extracts the soundtrack into MP3, M4A, Opus, or WAV at High (320 kbps) or Standard (128 kbps) quality.",
      },
      {
        q: "Can I pick a specific raw stream ID?",
        a: "Yes. Open the All streams inspector below the preview to view every individual video and audio stream with its format ID, FPS, codec, and estimated file size.",
      },
    ],
  },
  {
    title: "Clip Trimming, Subtitles & Batch Queue",
    items: [
      {
        q: "How does Clip Trimming work?",
        a: "Toggle Trim clip in the Export panel, then drag the timeline sliders, click a preset (First 30s, First 1m, Reset full), or type exact MM:SS / HH:MM:SS timestamps. Only that segment is cut and exported.",
      },
      {
        q: "Can I download or embed YouTube subtitles?",
        a: "Yes. When a video has manual captions or auto-generated subtitles, you can download them directly as .SRT or .VTT files or check Embed to include the chosen subtitle track inside your video.",
      },
      {
        q: "How many videos can I process in Batch mode?",
        a: "Batch mode lets you paste up to 10 YouTube URLs at once, inspect their metadata in parallel, and download them with shared format settings.",
      },
    ],
  },
  {
    title: "Privacy, Rate Limits & Legal",
    items: [
      {
        q: "Does YTDLER store my download history on a server?",
        a: "No. Download History is saved strictly inside your own browser using localStorage. Temporary server files created during processing are removed automatically.",
      },
      {
        q: "Why did I see a rate limit notice (HTTP 429)?",
        a: "To keep the service fair and responsive for everyone, requests are limited per IP address (30 metadata lookups/min, 8 download jobs/min, and max 2 concurrent downloads per IP). If you hit the limit, wait for the countdown timer to finish and try again.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-3 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Everything you need to know about downloading videos, extracting
            audio, trimming clips, and exporting captions with YTDLER.
          </p>
        </header>

        <div className="space-y-8">
          {FAQ_GROUPS.map((group) => (
            <section key={group.title} className="space-y-3">
              <h2 className="font-display text-lg font-bold text-foreground">
                {group.title}
              </h2>
              <div className="space-y-2.5">
                {group.items.map((item) => (
                  <details
                    key={item.q}
                    className="accordion sheet-elevated rounded-[20px] px-5 py-4"
                  >
                    <summary className="cursor-pointer list-none font-display text-sm font-bold text-foreground">
                      {item.q}
                    </summary>
                    <p className="pt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="sheet-elevated flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-6">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-foreground">
              Still have a question?
            </h2>
            <p className="text-xs text-muted-foreground">
              Check our Legal notice or reach out through the Contact page.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/contact"
              className="press inline-flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Contact Us
            </Link>
            <Link
              href="/legal"
              className="press inline-flex h-10 items-center rounded-xl bg-secondary px-4 text-xs font-medium text-foreground hover:bg-secondary/80"
            >
              Legal &amp; DMCA
            </Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
