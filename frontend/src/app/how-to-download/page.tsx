import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "How to Download Videos, Audio & Clips - YTDLER",
  description:
    "Step-by-step instructions for saving public videos, MP3 audio, custom bitrates, trimmed clips, and captions on desktop, iPhone, and Android.",
};

const GUIDES = [
  {
    title: "1. Desktop (Windows, macOS, Linux)",
    steps: [
      "Copy any public video or short clip link from your browser address bar.",
      "Open YTDLER and paste the link (or press Ctrl+K / Cmd+K to jump straight to the input).",
      "Choose Video or Audio, pick your resolution and container (.MP4, .MKV, .WEBM, .MP3, .M4A, .OPUS, or .WAV), and click Download.",
      "Watch the live progress bar reach 100% and save directly to your browser Downloads folder.",
    ],
  },
  {
    title: "2. iPhone & iPad (iOS Safari)",
    steps: [
      "Tap Share on the video you want to save and choose Copy Link.",
      "Open YTDLER in Safari, tap Paste, and wait for the stream list to load.",
      "Select MP4 for universal playback in the Photos and Files apps, then tap Download.",
      "Open the Safari Downloads arrow in the address bar and choose Save Video to store it in Photos.",
    ],
  },
  {
    title: "3. Android (Chrome, Firefox, Edge)",
    steps: [
      "Tap Share -> Copy Link on any public video or vertical short.",
      "Paste the URL into YTDLER in your mobile browser.",
      "Pick your quality (or switch to Audio for MP3/Opus) and tap Download.",
      "Finished files appear immediately in your device Downloads and Gallery folders.",
    ],
  },
  {
    title: "4. Custom Bitrates, Clip Trimming & Captions",
    steps: [
      "Custom bitrates: Toggle Custom bitrate inside the Export card to choose exact video (AV1, VP9, H.264) and audio (Opus, AAC) stream bitrates.",
      "Clip trimming: Toggle Trim clip and drag the interactive timeline handles or enter MM:SS timestamps to save only the segment you need.",
      "Captions: Select any available caption language and export standalone .SRT or .VTT files, or check Embed to include subtitles inside MP4/MKV.",
    ],
  },
];

export default function HowToDownloadPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Guide
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            How to Download with YTDLER
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Save public videos, audio tracks, trimmed clips, and captions on any
            device without installing software or creating an account.
          </p>
        </header>

        <div className="space-y-4">
          {GUIDES.map((guide) => (
            <section
              key={guide.title}
              className="sheet-elevated rounded-[24px] p-6 sm:p-7"
            >
              <h2 className="font-display text-lg font-bold text-foreground">
                {guide.title}
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <section className="sheet-elevated rounded-[24px] p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold text-foreground">
            Faster workflows
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <strong className="text-foreground">Instant paste prefetch:</strong>{" "}
              Pasting a valid link begins fetching streams in the background
              before you even click Download.
            </li>
            <li>
              <strong className="text-foreground">Bookmarklet:</strong> Use our{" "}
              <Link
                href="/bookmarklet"
                className="text-foreground underline underline-offset-4"
              >
                Quick Save Bookmarklet
              </Link>{" "}
              to open the current video tab straight in YTDLER with one click.
            </li>
            <li>
              <strong className="text-foreground">Batch queue:</strong> Process
              up to 10 links at once on the{" "}
              <Link
                href="/batch-downloader"
                className="text-foreground underline underline-offset-4"
              >
                Batch Downloader
              </Link>{" "}
              page.
            </li>
          </ul>
        </section>
      </div>
    </SiteShell>
  );
}
