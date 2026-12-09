import type { Metadata } from "next";
import { SiteShell } from "@/components/features/SiteShell";
import { BookmarkletClient } from "./BookmarkletClient";

export const metadata: Metadata = {
  title: "Quick Save Bookmarklet - YTDLER",
  description:
    "Open any public video directly in YTDLER with one click from your bookmarks bar without installing a browser extension.",
};

export default function BookmarkletPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Helper
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Quick Save Bookmarklet
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Send the active video tab straight to YTDLER in one click with zero
            browser extensions or background permissions.
          </p>
        </header>

        <BookmarkletClient />
      </div>
    </SiteShell>
  );
}
