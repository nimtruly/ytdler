"use client"

import { Download, History, ListVideo, Moon, Sun } from "lucide-react"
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
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-2.5 rounded-lg px-1 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Download className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">
            ytdler
          </span>
        </button>

        <nav
          aria-label="Workspace mode"
          className="flex items-center rounded-lg border border-border bg-secondary/60 p-1"
        >
          <button
            type="button"
            onClick={() => onModeChange("single")}
            aria-pressed={mode === "single"}
            className={`min-h-[36px] rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              mode === "single"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Single URL
          </button>
          <button
            type="button"
            onClick={() => onModeChange("batch")}
            aria-pressed={mode === "batch"}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              mode === "batch"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ListVideo className="h-4 w-4" aria-hidden="true" />
            <span>Batch Queue</span>
          </button>
        </nav>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={isHistoryOpen ? "secondary" : "ghost"}
            size="sm"
            onClick={onToggleHistory}
            aria-expanded={isHistoryOpen}
            aria-controls="recent-history-panel"
            className="h-10 gap-2 px-3"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">History</span>
            {historyCount > 0 && (
              <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-primary">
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
            className="h-10 w-10"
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
