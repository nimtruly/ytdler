import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "Supported Formats & Roadmap - YTDLER",
  description:
    "Explore every video container, audio codec, caption format, and bitrate tier supported by YTDLER today, plus upcoming platform expansion.",
};

const FORMAT_GROUPS = [
  {
    title: "Video Containers",
    items: [
      { name: "MP4 (.mp4)", detail: "Universal playback across iOS, macOS, Windows, Android, and editors. Up to 8K." },
      { name: "MKV (.mkv)", detail: "Lossless Video + Audio packaging for highest-bitrate VP9/AV1 video + Opus audio without re-encoding." },
      { name: "WebM (.webm)", detail: "Native web video container optimized for VP9 and AV1 streams." },
    ],
  },
  {
    title: "Audio Formats",
    items: [
      { name: "MP3 (.mp3)", detail: "High (320 kbps) or Standard (128 kbps) compatibility for every music player." },
      { name: "M4A (.m4a)", detail: "Native AAC stream fast-path with zero unnecessary transcoding." },
      { name: "Opus (.opus)", detail: "Highest-efficiency native audio stream (~160 kbps) directly from source." },
      { name: "WAV (.wav)", detail: "Uncompressed PCM audio ready for DAWs and video editors." },
    ],
  },
  {
    title: "Captions & Covers",
    items: [
      { name: "SubRip (.srt)", detail: "Standard timecoded subtitle file for VLC, Premiere, and DaVinci Resolve." },
      { name: "WebVTT (.vtt)", detail: "Web-native caption format for HTML5 players and transcripts." },
      { name: "HD Cover (.jpg)", detail: "Full 1280x720 cover image lookup with automatic SD/HQ fallback." },
    ],
  },
];

export default function SupportedFormatsPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Capabilities
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Supported Formats & Roadmap
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every container, codec, bitrate control, and caption format
            supported by YTDLER today.
          </p>
        </header>

        <div className="space-y-4">
          {FORMAT_GROUPS.map((group) => (
            <section
              key={group.title}
              className="sheet-elevated rounded-[24px] p-6 sm:p-7"
            >
              <h2 className="font-display text-lg font-bold text-foreground">
                {group.title}
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                {group.items.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl bg-secondary/60 px-4 py-3"
                  >
                    <dt className="font-mono text-xs font-semibold text-foreground">
                      {item.name}
                    </dt>
                    <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <section className="sheet-elevated rounded-[24px] p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold text-foreground">
            Platform Roadmap
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            YTDLER currently focuses on public watch links, vertical shorts,
            music tracks, and shortened video URLs with maximum speed and
            reliability. Additional public video platforms will be added
            gradually with the same strict SSRF allowlist and rate-limit
            safeguards.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Need a specific format or workflow?{" "}
            <Link
              href="/contact"
              className="text-foreground underline underline-offset-4"
            >
              Send feedback
            </Link>
            .
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
