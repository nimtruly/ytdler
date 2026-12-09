import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "About YTDLER - YouTube Media Extractor",
  description:
    "Learn how YTDLER works, supported video/audio containers, real-time progress pipeline, and privacy-first architecture.",
};

const FORMAT_MATRIX = [
  { category: "Video", formats: "MP4, MKV, WebM (144p up to 8K)" },
  { category: "Audio", formats: "MP3, M4A, Opus, WAV (128 & 320 kbps)" },
  { category: "Clips", formats: "Exact start/end timestamp trimming" },
  { category: "Captions", formats: "SRT, VTT download or video embed" },
  { category: "Covers", formats: "HD JPG thumbnails (1280x720)" },
];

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
              Original Quality &amp; Live Progress
            </h2>
            <p>
              YTDLER inspects every stream exposed by YouTube, downloads video
              and audio streams in parallel, and combines or converts them into
              your chosen format while streaming real-time percentage, speed,
              and ETA updates directly to your browser.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-foreground">
              Supported Outputs
            </h2>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FORMAT_MATRIX.map((row) => (
                <div
                  key={row.category}
                  className="rounded-xl bg-secondary/70 px-4 py-3"
                >
                  <dt className="font-display text-xs font-bold text-foreground">
                    {row.category}
                  </dt>
                  <dd className="mt-0.5 text-xs text-muted-foreground">
                    {row.formats}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              Privacy-First Architecture
            </h2>
            <p>
              There are no user accounts, no tracking cookies, and no databases
              storing what you download. Temporary media files are removed
              automatically, and your recent history stays strictly inside your
              own browser.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              href="/"
              className="press inline-flex h-10 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Open Downloader
            </Link>
            <Link
              href="/faq"
              className="press inline-flex h-10 items-center rounded-xl bg-secondary px-4 text-xs font-medium text-foreground hover:bg-secondary/80"
            >
              Read FAQ
            </Link>
            <Link
              href="/legal"
              className="press inline-flex h-10 items-center rounded-xl bg-secondary px-4 text-xs font-medium text-foreground hover:bg-secondary/80"
            >
              Legal &amp; DMCA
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
