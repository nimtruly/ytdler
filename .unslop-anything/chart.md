# Project Chart - YTDLER

- **Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI + Express.js / `yt-dlp-wrap` backend.
- **Platforms:** Web (desktop and mobile).
- **Brand decisions (aligned with IGDLER):**
  - **Theme:** Warm monochrome only: dark mode default (`#111110` Obsidian Off-Black / `#181816` Charcoal Slate / `#f2f1ec` Warm Bone), light mode option (`#f4f3ef` Warm Paper / `#faf9f6` Alabaster Sheet / `#171715` Charcoal Ink). No accent color and no gradients.
  - **Typography:** `Archivo` display (`font-stretch: 112%`, tight tracking) + `Inter` body (`cv11`, `ss01`, `tabular-nums`).
  - **Surfaces:** Softly elevated `rounded-[24px]` to `rounded-[28px]` monochrome sheets without harsh resting box outlines.
  - **Motion:** Pure CSS `--ease-out-expo` grammar (`.press`, `.result-in`, `.rise`, `.word-in`, `.turn-in`, `.pop`, error nudge).
- **Accepted exceptions:** `Inter` is an intentional brand choice paired with `Archivo` display (from IGDLER's DESIGN.md).
