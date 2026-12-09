"use client"

import { History, ListVideo, Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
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
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          className="inline-flex items-center gap-2 rounded-md py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="h-4 w-4 fill-primary"
          >
            <path d="M3.5 2.75a.75.75 0 0 1 1.14-.64l8.5 5.25a.75.75 0 0 1 0 1.28l-8.5 5.25a.75.75 0 0 1-1.14-.64V2.75Z" />
          </svg>
          <span className="font-mono text-sm font-semibold tracking-tight text-foreground">
            ytdler
          </span>
        </button>

        <nav
          aria-label="Workspace mode"
          className="flex items-center gap-1 rounded-lg bg-card p-1"
        >
          <button
            type="button"
            onClick={() => onModeChange("single")}
            aria-pressed={mode === "single"}
            className={`min-h-[32px] rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              mode === "single"
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Single
          </button>
          <button
            type="button"
            onClick={() => onModeChange("batch")}
            aria-pressed={mode === "batch"}
            className={`flex min-h-[32px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              mode === "batch"
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ListVideo className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Batch</span>
          </button>
        </nav>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={isHistoryOpen ? "secondary" : "ghost"}
            size="sm"
            onClick={onToggleHistory}
            aria-expanded={isHistoryOpen}
            aria-controls="recent-history-panel"
            className="h-9 gap-1.5 px-2.5 text-xs"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">History</span>
            {historyCount > 0 && (
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {historyCount}
              </span>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="h-9 w-9"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
