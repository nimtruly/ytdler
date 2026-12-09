"use client"

import Link from "next/link"
import { History, ListVideo, Moon, Sun } from "lucide-react"
import { useTheme } from "@/components/features/ThemeProvider"
import { SiteFooter } from "@/components/features/SiteFooter"

interface SiteShellProps {
  children: React.ReactNode
}

const navControl =
  "press inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"

export function SiteShell({ children }: SiteShellProps) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            translate="no"
            aria-label="YTDLER Home"
            className="group/logo press flex shrink-0 items-center gap-2.5 rounded-xl font-display text-[17px] font-extrabold text-foreground"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground transition-transform duration-300 ease-out-expo group-hover/logo:-rotate-6"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 transition-transform duration-300 ease-out-expo group-hover/logo:translate-y-0.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 4v11" />
                <path d="m7 11 5 5 5-5" />
                <path d="M5 20h14" />
              </svg>
            </span>
            YTDLER
          </Link>

          <nav aria-label="Main" className="flex items-center gap-1">
            <Link href="/" className={navControl}>
              Downloader
            </Link>
            <Link href="/how-to-download" className={`${navControl} hidden md:inline-flex`}>
              Guide
            </Link>
            <Link href="/faq" className={`${navControl} hidden sm:inline-flex`}>
              FAQ
            </Link>
            <Link href="/batch-downloader" className={navControl}>
              <ListVideo className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Batch</span>
            </Link>
            <Link href="/history" className={navControl}>
              <History className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className={`${navControl} w-10 px-0`}
            >
              {theme === "dark" ? (
                <Sun key="sun" className="turn-in h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon key="moon" className="turn-in h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:py-12"
      >
        {children}
      </main>

      <SiteFooter />
    </div>
  )
}
