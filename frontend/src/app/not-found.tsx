import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-16 text-center text-foreground">
      <div className="sheet-elevated w-full max-w-md space-y-5 rounded-[26px] p-8">
        <p className="font-mono text-sm font-semibold text-muted-foreground">
          404
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Page not found
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The page you requested does not exist or may have moved. Head back to
          the downloader or open one of our tools below.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="press inline-flex h-11 items-center gap-2 rounded-[14px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to YTDLER
          </Link>
          <Link
            href="/youtube-to-mp3"
            className="press inline-flex h-11 items-center rounded-[14px] bg-secondary px-4 text-sm font-medium text-foreground hover:bg-secondary/80"
          >
            YouTube to MP3
          </Link>
          <Link
            href="/faq"
            className="press inline-flex h-11 items-center rounded-[14px] bg-secondary px-4 text-sm font-medium text-foreground hover:bg-secondary/80"
          >
            FAQ
          </Link>
          <Link
            href="/legal"
            className="press inline-flex h-11 items-center rounded-[14px] bg-secondary px-4 text-sm font-medium text-foreground hover:bg-secondary/80"
          >
            Legal
          </Link>
        </div>
      </div>
    </div>
  );
}
