import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "Terms of Service - YTDLER",
  description:
    "Terms and conditions, acceptable use, IP rate limits, copyright responsibility, and liability limits for YTDLER.",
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
            Last updated: December 9, 2026
          </p>
        </header>

        <section className="sheet-elevated space-y-6 rounded-[24px] p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using YTDLER, you agree to be bound by these Terms
              of Service, our{" "}
              <Link href="/privacy" className="text-foreground underline">
                Privacy Policy
              </Link>
              , and our{" "}
              <Link href="/legal" className="text-foreground underline">
                Legal &amp; Copyright Notice
              </Link>
              .
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              2. Permitted Use &amp; Copyright Compliance
            </h2>
            <p>
              YTDLER is intended strictly for personal, educational, archival,
              or authorized offline use of publicly available YouTube media. You
              agree that you will only download content that you own, have a
              valid license for, or have permission from the copyright holder to
              save.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              3. Prohibited Conduct &amp; Rate Limits
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Automated scraping, bot traffic, or attempting to circumvent
                per-IP rate limits and concurrency caps is strictly prohibited.
              </li>
              <li>
                Do not use YTDLER to bypass DRM, private video controls, or
                paid content restrictions.
              </li>
              <li>
                Do not redistribute downloaded copyrighted works without
                authorization.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              4. Service Availability &amp; Upstream Changes
            </h2>
            <p>
              YTDLER relies on upstream public stream formats that may change
              without notice. We do not guarantee uninterrupted availability,
              specific resolutions, or compatibility with every video.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              5. Disclaimer of Warranties &amp; Limitation of Liability
            </h2>
            <p>
              YTDLER is provided &quot;as is&quot; and &quot;as available&quot;
              without warranties of any kind, express or implied. To the maximum
              extent permitted by law, YTDLER and its maintainers shall not be
              liable for any indirect, incidental, or consequential damages
              arising from your use of the service.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              6. Non-Affiliation
            </h2>
            <p>
              YTDLER is an independent project and is not affiliated with,
              endorsed by, or sponsored by YouTube or Google LLC.
            </p>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
