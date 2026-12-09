import type { Metadata } from "next";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "API & Self-Hosting - YTDLER",
  description:
    "Overview of YTDLER JSON metadata, SSE download progress, HTTP Range streaming endpoints, and rate-limit rules.",
};

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/video/info?url=<encoded_url>",
    desc: "Returns video metadata, available stream bitrates (tbr/vbr/abr), and caption tracks. Supports Brotli/Gzip compression and weak ETag / 304 revalidation.",
  },
  {
    method: "POST",
    path: "/api/video/jobs",
    desc: "Starts (or reuses a cached/active) download job with optional format, quality, container, formatId, audioFormatId, startTime, endTime, and embedSubs. Returns 202 with { jobId, cached }.",
  },
  {
    method: "GET",
    path: "/api/video/jobs/:jobId/events",
    desc: "Server-Sent Events (SSE) stream emitting real-time percent, stage, speed, and ETA updates until ready or error.",
  },
  {
    method: "GET / HEAD",
    path: "/api/video/jobs/:jobId/file",
    desc: "Streams the prepared file with RFC 5987 Content-Disposition and HTTP Range (206 Partial Content) resumable download support.",
  },
  {
    method: "GET",
    path: "/api/video/subtitles?url=<url>&lang=en&format=srt",
    desc: "Exports manual or auto-generated closed captions in .SRT or .VTT format.",
  },
  {
    method: "GET",
    path: "/api/video/thumbnail?url=<url>",
    desc: "Proxies the highest-resolution cover image (1280x720 JPG with SD/HQ fallback).",
  },
];

export default function DevelopersPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Developers
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            API & Architecture
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            YTDLER runs a TypeScript Express backend with real-time SSE
            progress, bounded LRU file caching, and per-IP rate limiting.
          </p>
        </header>

        <section className="sheet-elevated rounded-[24px] p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold text-foreground">
            Endpoints
          </h2>
          <div className="mt-4 space-y-3">
            {ENDPOINTS.map((ep) => (
              <div
                key={ep.path}
                className="rounded-xl bg-secondary/60 px-4 py-3.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-background px-2 py-0.5 font-mono text-[11px] font-bold text-foreground">
                    {ep.method}
                  </span>
                  <code className="break-all font-mono text-xs text-foreground">
                    {ep.path}
                  </code>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {ep.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="sheet-elevated rounded-[24px] p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold text-foreground">
            Rate Limits & Fair Use
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>Metadata lookups: 30 requests per minute per IP.</li>
            <li>Downloads and jobs: 8 requests per minute per IP (max 2 concurrent per IP).</li>
            <li>Subtitles: 15 requests per minute per IP.</li>
            <li>Thumbnails: 40 requests per minute per IP.</li>
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Automated scraping or high-volume abuse is blocked automatically.
            For heavy workloads, self-host your own instance on a VPS or Oracle
            Cloud Always Free VM.
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
