"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Copy } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";

export function BookmarkletClient() {
  const [origin, setOrigin] = useState("https://your-ytdler-domain.com");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const bookmarkletCode = `javascript:(function(){var u=new URL(location.href);var id=u.searchParams.get('v')||(u.pathname.match(/\\/(?:shorts|embed|live)\\/([a-zA-Z0-9_-]{11})/)||[])[1];if(!id&&u.hostname.indexOf('youtu.be')!==-1){id=u.pathname.split('/').filter(Boolean)[0];}if(id){window.open('${origin}/?v='+encodeURIComponent(id),'_blank','noopener');}else{window.open('${origin}/','_blank','noopener');}})();`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopied(true);
      toast.success("Bookmarklet code copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed. Select and copy manually.");
    }
  };

  return (
    <div className="space-y-6">
      <section className="sheet-elevated rounded-[24px] p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          <span>Zero-Extension Helper</span>
        </div>
        <h2 className="mt-2 font-display text-xl font-bold text-foreground">
          One-click browser bookmarklet
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Skip browser extensions and permissions. Save this lightweight
          bookmark once, and click it on any public video page to jump straight
          into YTDLER with that video preloaded.
        </p>

        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Click Copy Bookmarklet below.</li>
          <li>
            Right-click your browser bookmarks bar and choose{" "}
            <strong className="text-foreground">Add page</strong> (or{" "}
            <strong className="text-foreground">Add bookmark</strong>).
          </li>
          <li>
            Name it <strong className="text-foreground">Save with YTDLER</strong>{" "}
            and paste the copied code into the URL field.
          </li>
          <li>
            Click the bookmark while viewing any supported public video to open
            it directly in YTDLER.
          </li>
        </ol>

        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Bookmarklet URL
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void copyCode()}
              className="h-8 gap-1.5 text-xs"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy Bookmarklet"}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
            <code>{bookmarkletCode}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
