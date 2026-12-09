"use client"

import { History, ListVideo, Moon, Sun } from "lucide-react"
import { useTheme } from "@/components/features/ThemeProvider"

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
  "press inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"

export function AppHeader({
  mode,
  onModeChange,
  historyCount,
  isHistoryOpen,
  onToggleHistory,
  onResetHome,
}: AppHeaderProps) {
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          translate="no"
          aria-label="YTDLER Home"
          className="group/logo press flex shrink-0 items-center gap-2.5 rounded-xl font-display text-[17px] font-extrabold text-foreground"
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

        <nav aria-label="Main" className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onModeChange("single")}
            aria-pressed={mode === "single"}
            className={`${navControl} ${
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
            <span>Batch</span>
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
            <span className="hidden sm:inline">History</span>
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
  )
}
