import type { Metadata } from "next";
import { SiteShell } from "@/components/features/SiteShell";

export const metadata: Metadata = {
  title: "Privacy Policy - YTDLER",
  description:
    "How YTDLER handles links, temporary media processing, local browser history, and IP rate limiting.",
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
            Last updated: December 6, 2026
          </p>
        </header>

        <section className="sheet-elevated space-y-6 rounded-[24px] p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              1. No accounts or tracking profiles
            </h2>
            <p>
              YTDLER does not require registration, login, or YouTube account
              credentials. We do not sell, rent, or share personal profiles with
              third parties.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              2. Temporary media processing
            </h2>
            <p>
              When you request video metadata or a file download, the submitted
              URL is processed temporarily on the server solely to fetch streams
              or mux audio and video. Temporary media files are automatically
              deleted immediately after streaming completes or if a transfer is
              canceled.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              3. Local-first browser storage
            </h2>
            <p>
              Your Download History and theme preference are stored strictly in
              your own browser via localStorage. You can clear your history at
              any time from the History panel or the Download History page.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              4. IP rate limiting
            </h2>
            <p>
              To protect server availability and prevent automated abuse,
              request counts per IP address are held briefly in volatile server
              memory for rolling 60-second windows and are automatically discarded
              when the window expires.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              5. Contact
            </h2>
            <p>
              If you have privacy questions or requests, reach out via our
              Contact page.
            </p>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
