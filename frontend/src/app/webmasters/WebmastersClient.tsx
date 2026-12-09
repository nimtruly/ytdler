"use client";

import { useEffect, useState } from "react";
import { Check, Code2, Copy, ExternalLink } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";

type ButtonVariant = "dark" | "light" | "subtle";

export function WebmastersClient() {
  const [origin, setOrigin] = useState("https://your-ytdler-domain.com");
  const [label, setLabel] = useState("Download video with YTDLER");
  const [sampleId, setSampleId] = useState("dQw4w9WgXcQ");
  const [variant, setVariant] = useState<ButtonVariant>("dark");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const cleanId = sampleId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 11) || "VIDEO_ID";
  const targetUrl = `${origin}/?v=${cleanId}`;

  const inlineStyle =
    variant === "dark"
      ? "display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:12px;background:#111110;color:#f4f3ef;font-family:system-ui,sans-serif;font-size:14px;font-weight:600;text-decoration:none;"
      : variant === "light"
        ? "display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:12px;background:#f4f3ef;color:#111110;font-family:system-ui,sans-serif;font-size:14px;font-weight:600;text-decoration:none;"
        : "display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;background:#262624;color:#f4f3ef;font-family:system-ui,sans-serif;font-size:13px;font-weight:500;text-decoration:none;";

  const htmlSnippet = `<a href="${targetUrl}" target="_blank" rel="noopener noreferrer" style="${inlineStyle}">${label || "Download video"}</a>`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Copy failed. Select and copy manually.");
    }
  };

  return (
    <div className="space-y-6">
      <section className="sheet-elevated rounded-[24px] p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Code2 className="h-4 w-4" aria-hidden="true" />
          <span>Embed Button Generator</span>
        </div>
        <h2 className="mt-2 font-display text-xl font-bold text-foreground">
          Add a direct download link to your site
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Generate a lightweight, zero-script HTML button that opens any public
          video directly in YTDLER ready for export.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="wm-label"
              className="text-xs font-medium text-muted-foreground"
            >
              Button text
            </label>
            <input
              id="wm-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={60}
              className="h-10 w-full rounded-xl bg-secondary px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="wm-id"
              className="text-xs font-medium text-muted-foreground"
            >
              Video ID (11 characters)
            </label>
            <input
              id="wm-id"
              type="text"
              value={sampleId}
              onChange={(e) => setSampleId(e.target.value)}
              maxLength={11}
              className="h-10 w-full rounded-xl bg-secondary px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Button theme
          </span>
          <div className="inline-flex gap-1 rounded-xl bg-secondary p-1">
            {(["dark", "light", "subtle"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  variant === v
                    ? "bg-background text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-2xl bg-secondary/70 p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Live preview
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
                variant === "dark"
                  ? "bg-[#111110] text-[#f4f3ef]"
                  : variant === "light"
                    ? "bg-[#f4f3ef] text-[#111110]"
                    : "bg-[#262624] text-[#f4f3ef]"
              }`}
            >
              <span>{label || "Download video"}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              HTML snippet (no external JS required)
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void copyText("html", htmlSnippet)}
              className="h-8 gap-1.5 text-xs"
            >
              {copiedKey === "html" ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedKey === "html" ? "Copied" : "Copy HTML"}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
            <code>{htmlSnippet}</code>
          </pre>
        </div>
      </section>

      <section className="sheet-elevated rounded-[24px] p-6 sm:p-8">
        <h2 className="font-display text-lg font-bold text-foreground">
          URL deep-link parameters
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You can link directly into YTDLER without HTML widgets using clean
          query parameters:
        </p>
        <div className="mt-4 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/70 px-4 py-3">
            <div>
              <p className="font-mono text-xs text-foreground">
                {origin}/?v=VIDEO_ID
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Opens the single-video workspace and preloads all streams immediately.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void copyText("single", `${origin}/?v=${cleanId}`)}
              className="h-8 text-xs"
            >
              {copiedKey === "single" ? "Copied" : "Copy"}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/70 px-4 py-3">
            <div>
              <p className="font-mono text-xs text-foreground">
                {origin}/?mode=batch
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Opens the Batch Queue workspace for processing up to 10 links.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void copyText("batch", `${origin}/?mode=batch`)}
              className="h-8 text-xs"
            >
              {copiedKey === "batch" ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
