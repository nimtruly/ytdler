import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "About YTDLER - YouTube Media Downloader",
  description:
    "Learn about YTDLER, our supported YouTube formats, clip trimming, caption extraction, and privacy-first architecture.",
};

export default function AboutPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            About YTDLER
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            A focused, fast, and uncluttered media utility built for saving
            public YouTube videos, audio tracks, clips, thumbnails, and
            captions.
          </p>
        </header>

        <section className="sheet-elevated space-y-6 rounded-[24px] p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              Built for speed and original quality
            </h2>
            <p>
              YTDLER inspects every stream exposed by YouTube and muxes
              high-resolution video and audio cleanly into MP4, MKV, or WebM, or
              extracts audio directly into MP3, M4A, Opus, or WAV without
              unnecessary detours.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              Privacy-first by design
            </h2>
            <p>
              There are no user accounts, no tracking cookies, and no server
              databases storing what you download. Temporary media files are
              removed as soon as your browser finishes receiving them, and your
              recent history stays strictly on your own device.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/"
              className="press inline-flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Open Downloader
            </Link>
            <Link
              href="/youtube-clip-trimmer"
              className="press inline-flex h-10 items-center rounded-xl bg-secondary px-4 text-xs font-medium text-foreground hover:bg-secondary/80"
            >
              Try Clip Trimmer
            </Link>
            <Link
              href="/contact"
              className="press inline-flex h-10 items-center rounded-xl bg-secondary px-4 text-xs font-medium text-foreground hover:bg-secondary/80"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
