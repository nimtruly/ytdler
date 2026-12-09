import type { Metadata } from "next";
import { SiteShell } from "@/components/features/SiteShell";
import { WebmastersClient } from "./WebmastersClient";

export const metadata: Metadata = {
  title: "For Webmasters & Embeds - YTDLER",
  description:
    "Add lightweight, zero-script YTDLER download buttons and deep links to your blog, documentation, or creator site.",
};

export default function WebmastersPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            For Webmasters
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Embed & Deep-Link Tools
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Let visitors export your public videos, clips, or captions in one
            click using plain HTML links with zero tracking scripts.
          </p>
        </header>

        <WebmastersClient />
      </div>
    </SiteShell>
  );
}
