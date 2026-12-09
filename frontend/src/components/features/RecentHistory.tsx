"use client"

import { Download, ExternalLink, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VideoService } from "@/services/video.service"
import type { HistoryItem } from "@/types/video.types"

interface RecentHistoryProps {
  items: HistoryItem[]
  onInspect: (url: string) => void
  onRedownload: (item: HistoryItem) => void
  onRemove: (id: string) => void
  onClear: () => void
  onClose?: () => void
  inline?: boolean
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return "Just now"
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}

export function RecentHistory({
  items,
  onInspect,
  onRedownload,
  onRemove,
  onClear,
  onClose,
  inline = false,
}: RecentHistoryProps) {
  if (inline && items.length === 0) return null

  return (
    <aside
      id={inline ? undefined : "recent-history-panel"}
      aria-label="Recent downloads"
      className={inline ? "mx-auto mt-10 w-full max-w-6xl" : "mb-6"}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xs font-medium text-muted-foreground">
            Recent
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {items.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:underline"
            >
              Clear
            </button>
          )}
          {onClose && !inline && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close history"
              className="h-7 w-7"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="sheet-elevated rounded-[24px] px-5 py-8 text-center">
          <p className="text-sm font-medium text-foreground">
            No downloads yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Exported videos and audio appear here for one-click re-download.
          </p>
        </div>
      ) : (
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {items.map((item) => (
            <li
              key={item.id}
              className="group flex flex-col gap-2.5 rounded-[18px] bg-card px-4 py-3 transition-colors hover:bg-secondary/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={VideoService.getOptimizedThumbnail(
                    item.videoId,
                    "thumb",
                    item.thumbnail,
                  )}
                  onError={(e) => {
                    if (
                      item.thumbnail &&
                      e.currentTarget.src !== item.thumbnail
                    ) {
                      e.currentTarget.src = item.thumbnail
                    }
                  }}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-16 shrink-0 rounded bg-secondary object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {item.format.toUpperCase()} · {item.quality}
                    {item.container ? ` (.${item.container})` : ""} ·{" "}
                    {formatRelativeTime(item.timestamp)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1 self-end sm:self-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onInspect(item.url)}
                  className="h-9 px-2.5 text-xs"
                >
                  <ExternalLink className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Open
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onRedownload(item)}
                  className="h-9 px-2.5 text-xs"
                >
                  <Download className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Again
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.title} from history`}
                  className="h-9 w-9 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
