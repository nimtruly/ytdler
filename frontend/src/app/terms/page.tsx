import type { Metadata } from "next";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "Terms of Service - YTDLER",
  description:
    "Terms and conditions for using the YTDLER YouTube media downloader and tools.",
};

export default function TermsPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Terms of Service
          </h1>
          <p className="text-sm text-muted-foreground">
            Last updated: December 6, 2026
          </p>
        </header>

        <section className="sheet-elevated space-y-6 rounded-[24px] p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              1. Permitted use
            </h2>
            <p>
              YTDLER is provided as a technical utility for saving publicly
              accessible media that you own, have created, or have explicit
              permission from the rights holder to download.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              2. Intellectual property responsibility
            </h2>
            <p>
              You are solely responsible for complying with applicable copyright
              laws and platform terms in your jurisdiction. Do not use YTDLER to
              infringe copyrights or redistribute protected material without
              authorization.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              3. Fair use and rate limits
            </h2>
            <p>
              Automated scraping, bypassing IP rate limits, or overloading
              download endpoints is prohibited. Excessive requests from an IP
              address are automatically throttled with HTTP 429 responses.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              4. Non-affiliation
            </h2>
            <p>
              YTDLER is an independent project and is not affiliated with,
              endorsed by, or sponsored by YouTube or Google LLC.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              5. Disclaimer of warranty
            </h2>
            <p>
              The service is provided as-is without warranties of uninterrupted
              uptime or format availability, as upstream video platforms may
              change stream formats at any time.
            </p>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
