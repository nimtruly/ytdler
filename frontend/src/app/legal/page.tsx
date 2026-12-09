import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "Legal, Copyright & DMCA - YTDLER",
  description:
    "Legal notice, copyright compliance policy, DMCA takedown procedure, and non-affiliation statement for YTDLER.",
};

export default function LegalPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Legal &amp; Copyright Notice
          </h1>
          <p className="text-sm text-muted-foreground">
            Last updated: December 9, 2026
          </p>
        </header>

        <section className="sheet-elevated space-y-6 rounded-[24px] p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              1. Independent Technical Utility
            </h2>
            <p>
              YTDLER is an independent web utility that processes publicly
              accessible media URLs provided directly by the user. YTDLER does
              not host, index, search, or permanently store third-party video or
              audio content on its servers.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              2. Non-Affiliation with YouTube
            </h2>
            <p>
              YTDLER is not affiliated with, endorsed by, sponsored by, or
              connected to YouTube or Google LLC. All trademarks, service marks,
              and brand names remain the property of their respective owners.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              3. User Copyright Responsibility
            </h2>
            <p>
              By submitting a URL to YTDLER, you confirm that you either own the
              copyright to the media, hold a valid license (such as Creative
              Commons), or have explicit permission from the copyright holder to
              create an offline copy for personal, educational, or fair-use
              purposes permitted under local law.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              4. DMCA &amp; Rights Holder Inquiries
            </h2>
            <p>
              Because YTDLER does not archive or publish user-requested media,
              temporary processing files are automatically purged shortly after
              delivery. If you are a copyright owner or authorized agent and
              have concerns regarding how a URL is handled, please contact us
              through our{" "}
              <Link href="/contact" className="text-foreground underline">
                Contact page
              </Link>{" "}
              or email <span className="font-mono text-foreground">support@ytdler.live</span>{" "}
              with the specific details and proof of ownership so we can review
              and restrict access where appropriate.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              5. Related Policies
            </h2>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href="/terms"
                className="press inline-flex h-9 items-center rounded-xl bg-secondary px-3.5 text-xs font-medium text-foreground hover:bg-secondary/80"
              >
                Terms of Service
              </Link>
              <Link
                href="/privacy"
                className="press inline-flex h-9 items-center rounded-xl bg-secondary px-3.5 text-xs font-medium text-foreground hover:bg-secondary/80"
              >
                Privacy Policy
              </Link>
              <Link
                href="/faq"
                className="press inline-flex h-9 items-center rounded-xl bg-secondary px-3.5 text-xs font-medium text-foreground hover:bg-secondary/80"
              >
                FAQ
              </Link>
            </div>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
