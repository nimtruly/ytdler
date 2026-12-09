"use client"

import { useState } from "react"
import {
  CheckCircle2,
  ClipboardPaste,
  Download,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  AlertCircle,
} from "lucide-react"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatTimecode } from "@/components/features/ClipTimeline"
import { VideoService } from "@/services/video.service"
import type { VideoInfo } from "@/types/video.types"

interface QueueEntry {
  id: string
  url: string
  status: "loading" | "ready" | "error" | "downloading"
  info?: VideoInfo
  error?: string
}

interface BatchQueueProps {
  onSelectVideo: (url: string, info: VideoInfo) => void
  onRecordHistory: (
    url: string,
    info: VideoInfo,
    format: string,
    quality: string,
  ) => void
}

export function BatchQueue({
  onSelectVideo,
  onRecordHistory,
}: BatchQueueProps) {
  const [rawUrls, setRawUrls] = useState("")
  const [entries, setEntries] = useState<QueueEntry[]>([])
  const [format, setFormat] = useState<"video" | "audio">("video")
  const [quality, setQuality] = useState("1080p")

  const handleAddUrls = async () => {
    const lines = rawUrls
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      toast.error("Paste at least one YouTube URL")
      return
    }

    const validUrls = lines.filter((u) => VideoService.validateUrl(u))
    const invalidCount = lines.length - validUrls.length

    if (validUrls.length === 0) {
      toast.error("No valid YouTube URLs found")
      return
    }

    if (invalidCount > 0) {
      toast.error(
        `Skipped ${invalidCount} invalid URL${invalidCount > 1 ? "s" : ""}`,
      )
    }

    const existingIds = new Set(
      entries.map((e) => VideoService.extractVideoId(e.url) || e.url),
    )
    const uniqueNew = validUrls
      .filter((u) => {
        const key = VideoService.extractVideoId(u) || u
        if (existingIds.has(key)) return false
        existingIds.add(key)
        return true
      })
      .slice(0, 10)

    if (uniqueNew.length === 0) {
      toast("Those videos are already in your queue")
      return
    }

    const newEntries: QueueEntry[] = uniqueNew.map((url) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url,
      status: "loading",
    }))

    setEntries((prev) => [...newEntries, ...prev])
    setRawUrls("")

    await Promise.all(
      newEntries.map(async (entry) => {
        try {
          const info = await VideoService.getVideoInfo(entry.url)
          setEntries((prev) =>
            prev.map((item) =>
              item.id === entry.id
                ? { ...item, status: "ready", info }
                : item,
            ),
          )
        } catch (err) {
          setEntries((prev) =>
            prev.map((item) =>
              item.id === entry.id
                ? {
                    ...item,
                    status: "error",
                    error:
                      err instanceof Error ? err.message : "Failed to load",
                  }
                : item,
            ),
          )
        }
      }),
    )
  }

  const triggerEntryDownload = (entry: QueueEntry) => {
    if (!entry.info) return
    const suffix = `(${quality})`
    const downloadUrl = VideoService.getDownloadUrl({
      url: entry.url,
      format,
      quality,
      suffix,
    })
    VideoService.triggerBrowserDownload(downloadUrl)
    onRecordHistory(entry.url, entry.info, format, quality)
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entry.id ? { ...item, status: "downloading" } : item,
      ),
    )
    setTimeout(() => {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entry.id && item.status === "downloading"
            ? { ...item, status: "ready" }
            : item,
        ),
      )
    }, 1500)
  }

  const handleDownloadAll = () => {
    const readyItems = entries.filter((e) => e.status === "ready" && e.info)
    if (readyItems.length === 0) {
      toast.error("No ready videos in the queue")
      return
    }
    toast.success(`Starting ${readyItems.length} downloads...`)
    readyItems.forEach((entry, idx) => {
      setTimeout(() => triggerEntryDownload(entry), idx * 1200)
    })
  }

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id))
  }

  const readyCount = entries.filter((e) => e.status === "ready").length

  return (
    <section
      aria-labelledby="batch-queue-heading"
      className="mx-auto w-full max-w-3xl space-y-6 pt-4 md:pt-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          id="batch-queue-heading"
          className="text-2xl font-semibold tracking-[-0.025em] text-foreground"
        >
          Batch queue
        </h1>
        <span className="font-mono text-xs text-muted-foreground">
          Up to 10 URLs
        </span>
      </div>

      <div className="sheet-elevated space-y-4 rounded-[26px] p-5 sm:p-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="batch-urls-textarea"
              className="text-xs font-medium text-muted-foreground"
            >
              YouTube URLs (one per line)
            </Label>
            <button
              type="button"
              onClick={async () => {
                try {
                  const text = (await navigator.clipboard.readText()).trim()
                  if (!text) {
                    toast.error("Clipboard is empty")
                    return
                  }
                  setRawUrls((prev) => (prev ? `${prev}\n${text}` : text))
                } catch {
                  toast.error("Clipboard blocked - paste with Ctrl+V")
                }
              }}
              className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ClipboardPaste className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              Paste
            </button>
          </div>
          <textarea
            id="batch-urls-textarea"
            rows={4}
            value={rawUrls}
            onChange={(e) => setRawUrls(e.target.value)}
            placeholder={
              "https://www.youtube.com/watch?v=...\nhttps://youtu.be/..."
            }
            className="w-full resize-y rounded-lg bg-background px-3.5 py-2.5 font-mono text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xs"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={format}
              onValueChange={(v) => {
                const next = v as "video" | "audio"
                setFormat(next)
                setQuality(next === "audio" ? "320kbps" : "1080p")
              }}
            >
              <SelectTrigger
                className="h-9 w-28 bg-background text-xs"
                aria-label="Batch format"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="audio">Audio</SelectItem>
              </SelectContent>
            </Select>

            <Select value={quality} onValueChange={setQuality}>
              <SelectTrigger
                className="h-9 w-36 bg-background text-xs"
                aria-label="Batch quality"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {format === "video" ? (
                  <>
                    <SelectItem value="best">Best available</SelectItem>
                    <SelectItem value="2160p">4K (2160p)</SelectItem>
                    <SelectItem value="1080p">1080p Full HD</SelectItem>
                    <SelectItem value="720p">720p HD</SelectItem>
                    <SelectItem value="480p">480p SD</SelectItem>
                  </>
                ) : (
                  <>
                    <SelectItem value="320kbps">320 kbps MP3</SelectItem>
                    <SelectItem value="128kbps">128 kbps MP3</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleAddUrls}
              size="sm"
              className="h-9 px-4 text-xs font-semibold"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Add URLs
            </Button>
            {readyCount > 0 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDownloadAll}
                className="h-9 bg-background px-4 text-xs font-semibold"
              >
                <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Download all ({readyCount})
              </Button>
            )}
          </div>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="space-y-2.5" aria-live="polite">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium text-muted-foreground">
              Queue ({entries.length})
            </h2>
            <button
              type="button"
              onClick={() => setEntries([])}
              className="text-xs font-medium text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:underline"
            >
              Clear queue
            </button>
          </div>

          <ul className="space-y-1.5">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="sheet-elevated flex flex-col gap-3 rounded-[20px] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {entry.info?.thumbnail ? (
                    <img
                      src={VideoService.getOptimizedThumbnail(
                        entry.info.id,
                        "thumb",
                        entry.info.thumbnail,
                      )}
                      onError={(e) => {
                        if (
                          entry.info?.thumbnail &&
                          e.currentTarget.src !== entry.info.thumbnail
                        ) {
                          e.currentTarget.src = entry.info.thumbnail
                        }
                      }}
                      alt={entry.info.title}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-20 shrink-0 rounded-md bg-secondary object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-md bg-secondary">
                      {entry.status === "loading" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-destructive" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {entry.info ? (
                      <>
                        <p className="truncate text-sm font-medium text-foreground">
                          {entry.info.title}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                          {entry.info.author} · {formatTimecode(entry.info.duration)}
                        </p>
                      </>
                    ) : entry.status === "loading" ? (
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        Loading {entry.url}...
                      </p>
                    ) : (
                      <>
                        <p className="truncate text-xs font-medium text-destructive">
                          {entry.error || "Failed to load video"}
                        </p>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {entry.url}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                  {entry.info && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onSelectVideo(entry.url, entry.info!)}
                        className="h-8 px-2.5 text-xs"
                        title="Open full export options"
                      >
                        <ExternalLink className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Open
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => triggerEntryDownload(entry)}
                        disabled={entry.status === "downloading"}
                        className="h-8 px-3 text-xs"
                      >
                        {entry.status === "downloading" ? (
                          <>
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            Started
                          </>
                        ) : (
                          <>
                            <Download className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            Save
                          </>
                        )}
                      </Button>
                    </>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeEntry(entry.id)}
                    aria-label="Remove from queue"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
