import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "Privacy Policy - YTDLER",
  description:
    "How YTDLER handles links, temporary media processing, retention windows, local browser history, and IP rate limiting.",
};

export default function PrivacyPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground">
            Last updated: December 9, 2026
          </p>
        </header>

        <section className="sheet-elevated space-y-6 rounded-[24px] p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              1. Overview &amp; Zero-Account Principle
            </h2>
            <p>
              YTDLER is designed to operate without user accounts, sign-ins,
              or YouTube credentials. We do not collect your name, email
              address, or payment details when you use the downloader, and we do
              not build advertising or behavioral profiles.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              2. Information Processed During Requests
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-foreground">Submitted URLs:</strong>{" "}
                Used solely to resolve publicly available stream metadata or
                prepare your requested download. Metadata is cached briefly in
                server memory (up to 5 minutes) to speed up repeated lookups.
              </li>
              <li>
                <strong className="text-foreground">IP Addresses:</strong>{" "}
                Read transiently in volatile server memory to enforce rolling
                60-second rate limits and concurrent download caps. IP counters
                are never written to a persistent database and expire
                automatically.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              3. Temporary File Retention &amp; Deletion
            </h2>
            <p>
              When YTDLER downloads and prepares video, audio, or clip segments,
              the temporary file is stored under a randomized job ID on the
              server for at most 10 minutes so your browser can save it (and
              retry if needed). Expired files and any failed partial transfers
              are automatically deleted from disk.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              4. Local Browser Storage (History &amp; Theme)
            </h2>
            <p>
              Your Download History and light/dark theme preference are stored
              exclusively on your own device using browser{" "}
              <span className="font-mono text-foreground">localStorage</span>.
              This data never leaves your browser unless you clear it yourself
              from the{" "}
              <Link href="/history" className="text-foreground underline">
                History page
              </Link>
              .
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              5. Third-Party Services
            </h2>
            <p>
              When you load a video preview, your browser requests the video
              thumbnail directly from YouTube&apos;s image CDN (
              <span className="font-mono text-foreground">i.ytimg.com</span>).
              No third-party analytics trackers or ad networks are embedded in
              YTDLER.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              6. Contact &amp; Updates
            </h2>
            <p>
              Questions about this policy can be sent via our{" "}
              <Link href="/contact" className="text-foreground underline">
                Contact page
              </Link>
              . See also our{" "}
              <Link href="/terms" className="text-foreground underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/legal" className="text-foreground underline">
                Legal Notice
              </Link>
              .
            </p>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
