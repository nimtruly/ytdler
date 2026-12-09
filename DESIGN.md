# Design System: YTDLER

Adapted from the IGDLER editorial warm monochrome design system for YouTube media extraction.

## 1. Visual Theme & Atmosphere
Editorial, utilitarian, high-contrast warm monochrome. Dark mode (`#111110` Obsidian Off-Black) is the default theme, with Light mode (`#f4f3ef` Warm Paper) available via toggle. Every surface uses calibrated off-white and off-black tones rather than pure `#ffffff` or `#000000`. No decorative gradients, neon accents, or harsh box outlines.

## 2. Color Palette & Roles

### Dark Mode (Default: Obsidian Charcoal & Warm Bone)
- **Obsidian Off-Black** (`#111110` / `--background`): Default dark page canvas.
- **Charcoal Slate** (`#181816` / `--card`, `--popover`): Elevated cards, panels, and input shells.
- **Warm Bone** (`#f2f1ec` / `--foreground`, `--primary`): Primary headings, body copy, and primary buttons paired with `#111110` text.
- **Warm Charcoal** (`#232320` / `--secondary`, `--muted`, `--accent`): Secondary controls, icon tiles, and hover fills.
- **Warm Ash** (`#a6a49d` / `--muted-foreground`): Secondary text and metadata.
- **Soft Crimson** (`#ef5350` / `--destructive`): Validation errors and destructive actions only.

### Light Mode (Warm Paper & Charcoal Ink)
- **Warm Paper** (`#f4f3ef` / `--background`): Page canvas.
- **Alabaster Sheet** (`#faf9f6` / `--card`, `--popover`): Elevated panels and input shells.
- **Charcoal Ink** (`#171715` / `--foreground`): Headings and body copy.
- **Deep Ink** (`#1c1b18` / `--primary`): Primary buttons paired with `#faf9f6` text.
- **Stone Tint** (`#eae8e1` / `--secondary`, `--muted`, `--accent`): Secondary controls and hover fills.
- **Muted Graphite** (`#595852` / `--muted-foreground`): Secondary descriptions and metadata.
- **Alert Crimson** (`#c92a2a` / `--destructive`): Validation errors only.

## 3. Typography
- **Display Face**: `Archivo` (`font-display`, `font-stretch: 112%`, tight tracking `-0.02em` to `-0.035em`, `text-wrap: balance`).
- **Body & Controls**: `Inter` (`font-feature-settings: "cv11", "ss01"`, `tabular-nums` for durations, sizes, bitrates, and timestamps).
- **Mobile Input Floor**: All inputs use `>= 16px` (`text-base`) on mobile viewports to prevent iOS Safari focus zoom.

## 4. Motion Grammar
- `--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)`
- Tactile `.press` (`active:scale-[0.97]`), `.result-in`, `.rise`, `.pop`, `.nudge` on invalid submit, `.turn-in` on theme toggle, `.word-in` rotating placeholder hints, and `.search-progress-shell` animated perimeter sweep around the search box during active requests, all honoring `prefers-reduced-motion`.
- Centered hero layout with an interactive "One link, every format" grid linking to dedicated tool pages.
- Real-time SSE `DownloadProgressBar` showing live download/conversion percentage, stage, speed, ETA, and native anchor file saving.
- Complete published pages: `/faq`, `/legal`, `/privacy`, `/terms`, `/about`, `/contact`, `/history`, and 7 tool subpages.
