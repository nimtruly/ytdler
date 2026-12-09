import Link from "next/link";

const FOOTER_TOOLS = [
  { href: "/video-downloader", label: "Video Downloader" },
  { href: "/audio-converter", label: "Audio & MP3 Converter" },
  { href: "/shorts-downloader", label: "Short Video Downloader" },
  { href: "/clip-trimmer", label: "Video Clip Trimmer" },
  { href: "/subtitle-downloader", label: "Subtitle & Caption Saver" },
  { href: "/thumbnail-downloader", label: "HD Thumbnail Saver" },
  { href: "/batch-downloader", label: "Batch Link Downloader" },
];

const RESOURCE_LINKS = [
  { href: "/how-to-download", label: "How to Download" },
  { href: "/supported-formats", label: "Supported Formats" },
  { href: "/bookmarklet", label: "Quick Save Bookmarklet" },
  { href: "/webmasters", label: "For Webmasters" },
  { href: "/developers", label: "API & Developers" },
  { href: "/history", label: "Download History" },
];

const SITE_LINKS = [
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/legal", label: "Legal & DMCA" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/contact", label: "Contact" },
];

export function SiteFooter() {
  const currentYear = new Date().getFullYear();
  const linkClass =
    "inline-flex min-h-10 items-center rounded underline decoration-transparent underline-offset-4 transition-[color,text-decoration-color] duration-200 hover:text-foreground hover:decoration-current sm:min-h-8";

  return (
    <footer className="mt-16 w-full bg-card/70 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 text-[13px] text-muted-foreground sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <nav aria-label="Media tools" className="md:col-span-7">
            <p className="mb-3 font-display text-base font-bold text-foreground">
              Tools
            </p>
            <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 min-[380px]:grid-cols-2 sm:grid-cols-3">
              <li>
                <Link href="/" className={linkClass}>
                  Online Video Downloader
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

          <nav aria-label="Resources" className="md:col-span-5">
            <p className="mb-3 font-display text-base font-bold text-foreground">
              Resources
            </p>
            <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 min-[380px]:grid-cols-2">
              {RESOURCE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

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
          Disclaimer: YTDLER is an independent web utility and is not affiliated
          with, endorsed by, or sponsored by any third-party video hosting
          platform. All product names, logos, and trademarks belong to their
          respective owners. Users are solely responsible for respecting
          intellectual property rights and ensuring they have permission before
          saving content.
        </p>
      </div>
    </footer>
  );
}
