"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { ChevronDown, History, ListVideo, Moon, Sun } from "lucide-react"
import { useTheme } from "@/components/features/ThemeProvider"
import { YOUTUBE_TOOLS } from "@/config/tools"

export type WorkspaceMode = "single" | "batch"

interface AppHeaderProps {
  mode: WorkspaceMode
  onModeChange: (mode: WorkspaceMode) => void
  historyCount: number
  isHistoryOpen: boolean
  onToggleHistory: () => void
  onResetHome: () => void
}

const navControl =
  "press inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground min-[380px]:px-3"

export function AppHeader({
  mode,
  onModeChange,
  historyCount,
  isHistoryOpen,
  onToggleHistory,
  onResetHome,
}: AppHeaderProps) {
  const { theme, toggleTheme } = useTheme()
  const toolsMenuRef = useRef<HTMLDetailsElement | null>(null)

  useEffect(() => {
    const closeMenu = () => {
      toolsMenuRef.current?.removeAttribute("open")
    }
    const onPointerDown = (e: PointerEvent) => {
      if (
        toolsMenuRef.current?.open &&
        e.target instanceof Node &&
        !toolsMenuRef.current.contains(e.target)
      ) {
        closeMenu()
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && toolsMenuRef.current?.open) {
        closeMenu()
      }
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [])

  return (
    <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1.5 px-3 min-[360px]:gap-2 min-[360px]:px-4 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          translate="no"
          aria-label="YTDLER Home"
          className="group/logo press flex shrink-0 items-center gap-2 rounded-xl font-display text-[15px] font-extrabold text-foreground min-[360px]:gap-2.5 min-[360px]:text-[17px]"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/logo:-rotate-6"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/logo:translate-y-0.5"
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
        </button>

        <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-1">
          <details ref={toolsMenuRef} className="group relative">
            <summary
              className={`${navControl} cursor-pointer list-none select-none`}
            >
              <span>Tools</span>
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="sheet-elevated pop-in absolute right-0 top-full z-50 mt-2 w-64 rounded-[20px] p-2">
              <ul className="space-y-0.5">
                {YOUTUBE_TOOLS.map((t) => (
                  <li key={t.slug}>
                    <Link
                      href={`/${t.slug}`}
                      onClick={() => toolsMenuRef.current?.removeAttribute("open")}
                      className="press flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary"
                    >
                      <span>{t.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {t.tag}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </details>

          <Link
            href="/faq"
            className={`${navControl} hidden md:inline-flex`}
          >
            FAQ
          </Link>

          <button
            type="button"
            onClick={() => onModeChange("single")}
            aria-pressed={mode === "single"}
            className={`${navControl} hidden sm:inline-flex ${
              mode === "single" ? "bg-secondary text-foreground" : ""
            }`}
          >
            Single
          </button>

          <button
            type="button"
            onClick={() => onModeChange("batch")}
            aria-pressed={mode === "batch"}
            className={`${navControl} ${
              mode === "batch" ? "bg-secondary text-foreground" : ""
            }`}
          >
            <ListVideo className="h-4 w-4" aria-hidden="true" />
            <span className="hidden min-[440px]:inline">Batch</span>
          </button>

          <button
            type="button"
            onClick={onToggleHistory}
            aria-expanded={isHistoryOpen}
            aria-controls="recent-history-panel"
            aria-label="Download History"
            className={`${navControl} ${
              isHistoryOpen ? "bg-secondary text-foreground" : ""
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">History</span>
            {historyCount > 0 && (
              <span className="rounded-md bg-background/60 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                {historyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className={`${navControl} w-9 px-0 min-[360px]:w-10`}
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
  )
}
