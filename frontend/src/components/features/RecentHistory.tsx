"use client"

import { Clock, Download, ExternalLink, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { HistoryItem } from "@/types/video.types"

interface RecentHistoryProps {
  items: HistoryItem[]
  onInspect: (url: string) => void
  onRedownload: (item: HistoryItem) => void
  onRemove: (id: string) => void
  onClear: () => void
  onClose: () => void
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
}: RecentHistoryProps) {
  return (
    <aside
      id="recent-history-panel"
      aria-label="Recent downloads"
      className="surface-elevated mb-6 overflow-hidden rounded-2xl"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">
            Recent Downloads
          </h2>
          <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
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
              Clear all
            </button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close history panel"
            className="h-8 w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="text-sm font-medium text-foreground">
            No downloads yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Videos and audio you export will appear here for quick re-download.
          </p>
        </div>
      ) : (
        <ul className="max-h-72 divide-y divide-border overflow-y-auto">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  loading="lazy"
                  className="h-11 w-20 shrink-0 rounded-md bg-muted object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {item.format.toUpperCase()} · {item.quality}
                    {item.container ? ` (.${item.container})` : ""} ·{" "}
                    {formatRelativeTime(item.timestamp)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onInspect(item.url)}
                  className="h-8 px-2.5 text-xs"
                >
                  <ExternalLink className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Open
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onRedownload(item)}
                  className="h-8 px-2.5 text-xs"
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
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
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
