"use client"

import { AlertCircle, CheckCircle2, Download, Loader2, RotateCcw, X } from "lucide-react"
import { VideoService } from "@/services/video.service"
import type { DownloadJobProgress } from "@/types/video.types"

interface DownloadProgressBarProps {
  progress: DownloadJobProgress
  onRetry?: () => void
  onDismiss?: () => void
}

function formatBytes(bytes?: number): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function DownloadProgressBar({
  progress,
  onRetry,
  onDismiss,
}: DownloadProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(progress.percent)))
  const isReady = progress.status === "ready"
  const isError = progress.status === "error"
  const sizeLabel = formatBytes(progress.sizeBytes)

  const handleManualSave = () => {
    if (!progress.downloadUrl) return
    const fileUrl = VideoService.getJobFileUrl(progress.downloadUrl)
    VideoService.triggerBrowserDownload(fileUrl, progress.filename)
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fade-in space-y-2.5 rounded-xl bg-secondary/75 p-3.5"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-2 font-medium text-foreground">
          {isReady ? (
            <CheckCircle2
              className="pop h-4 w-4 shrink-0 text-foreground"
              aria-hidden="true"
            />
          ) : isError ? (
            <AlertCircle
              className="h-4 w-4 shrink-0 text-destructive"
              aria-hidden="true"
            />
          ) : (
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin text-foreground"
              aria-hidden="true"
            />
          )}
          <span className="truncate">{progress.stage}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
            {pct}%
          </span>
          {(isReady || isError) && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss progress"
              className="press flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Download and conversion progress"
        className="h-2 w-full overflow-hidden rounded-full bg-background"
      >
        <div
          className={`progress-fill-bar h-full rounded-full transition-[width] duration-300 ease-out ${
            isError ? "bg-destructive" : "bg-primary"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="min-w-0 flex-1 truncate font-mono tabular-nums">
          {isError
            ? progress.error || "Download failed. Please try again."
            : isReady
              ? [progress.filename, sizeLabel].filter(Boolean).join(" | ")
              : [
                  progress.speed ? `${progress.speed}` : null,
                  progress.eta ? `ETA ${progress.eta}` : null,
                ]
                  .filter(Boolean)
                  .join(" | ") || "Preparing stream..."}
        </span>

        {isReady && progress.downloadUrl && (
          <button
            type="button"
            onClick={handleManualSave}
            className="press inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            Save file
          </button>
        )}

        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="press inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-background px-2.5 text-[11px] font-semibold text-foreground hover:bg-background/80"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        )}
      </div>
    </div>
  )
}
