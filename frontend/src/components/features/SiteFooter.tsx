import Link from "next/link";

const FOOTER_TOOLS = [
  { href: "/youtube-video-downloader", label: "YouTube Video Downloader" },
  { href: "/youtube-to-mp3", label: "YouTube to MP3" },
  { href: "/youtube-shorts-downloader", label: "YouTube Shorts Downloader" },
  { href: "/youtube-clip-trimmer", label: "YouTube Clip Trimmer" },
  { href: "/youtube-subtitle-downloader", label: "YouTube Subtitle Downloader" },
  { href: "/youtube-thumbnail-downloader", label: "YouTube Thumbnail Downloader" },
  { href: "/youtube-batch-downloader", label: "YouTube Batch Downloader" },
];

const SITE_LINKS = [
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/legal", label: "Legal & DMCA" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/contact", label: "Contact" },
  { href: "/history", label: "Download History" },
];

export function SiteFooter() {
  const currentYear = new Date().getFullYear();
  const linkClass =
    "inline-flex min-h-10 items-center rounded underline decoration-transparent underline-offset-4 transition-[color,text-decoration-color] duration-200 hover:text-foreground hover:decoration-current sm:min-h-8";

  return (
    <footer className="mt-16 w-full bg-card/70 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 text-[13px] text-muted-foreground sm:px-6">
        <nav aria-label="YouTube tools">
          <p className="mb-3 font-display text-base font-bold text-foreground">
            YouTube Tools
          </p>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 min-[380px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
            <li>
              <Link href="/" className={linkClass}>
                YouTube Downloader
              </Link>
            </li>
            {FOOTER_TOOLS.map((tool) => (
              <li key={tool.href}>
                <Link href={tool.href} className={linkClass}>
                  {tool.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <nav
            aria-label="Site"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-medium text-foreground/85 sm:justify-start"
          >
            {SITE_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className={linkClass}>
                {item.label}
              </Link>
            ))}
          </nav>

          <p className="text-xs">
            © {currentYear} <span translate="no">YTDLER</span>. All rights
            reserved.
          </p>
        </div>

        <p className="border-t border-border/60 pt-6 text-center text-xs leading-relaxed sm:text-left">
          Disclaimer: YTDLER is an independent utility and is not affiliated
          with, endorsed by, or sponsored by YouTube or Google LLC. All product
          names, logos, and brands are property of their respective owners. Users
          are solely responsible for respecting intellectual property rights and
          ensuring they have permission before downloading content.
        </p>
      </div>
    </footer>
  );
}
