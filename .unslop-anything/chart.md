# Project Chart — ytdler

- **Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI (`@radix-ui/react-select`, `@radix-ui/react-label`, `@radix-ui/react-slot`) + Express.js / `yt-dlp-wrap` backend.
- **Platforms:** Web (desktop and mobile).
- **Top tasks:**
  1. Paste a YouTube / Shorts / Music link and export video, audio, trimmed clip, HD thumbnail, or SRT/VTT captions.
  2. Queue up to 10 YouTube URLs in Batch mode and download with shared format settings.
- **Brand decisions:**
  - **Typography:** `IBM Plex Sans` for UI + `IBM Plex Mono` for timecodes, video IDs, stream IDs, bitrates, and file sizes.
  - **Surfaces:** Borderless tonal surfaces (matte warm paper in light mode, deep charcoal in dark mode). No resting box outlines on cards, panels, inputs, or buttons.
  - **Accent:** Signal crimson (`#dc2626` light / `#ef4444` dark) reserved for the primary Download CTA, active clip timeline range, and keyboard focus rings.
  - **Signature:** Visual `ClipTimeline` bar directly beneath the 16:9 video frame with mono timecodes and quick 30s / 1m / full clip presets.
- **Accepted exceptions:** None.
