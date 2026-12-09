"use client"

import { useMemo, useState } from "react"
import { ChevronDown, ChevronUp, Download, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { DownloadRequest, VideoFormat } from "@/types/video.types"

interface FormatsTableProps {
  videoUrl: string
  formats: VideoFormat[]
  onDownload: (request: DownloadRequest) => void
  isDownloading: boolean
}

type FilterTab = "all" | "video" | "audio"

function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "—"
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getHeight(res: string): number {
  const match = res.match(/(\d+)x(\d+)/)
  if (match) return parseInt(match[2], 10)
  const h = parseInt(res, 10)
  return isNaN(h) ? 0 : h
}

export function FormatsTable({
  videoUrl,
  formats,
  onDownload,
  isDownloading,
}: FormatsTableProps) {
  const [expanded, setExpanded] = useState(false)
  const [filter, setFilter] = useState<FilterTab>("all")

  const filtered = useMemo(() => {
    const list = formats.filter((f) => {
      const hasVideo = Boolean(f.vcodec && f.vcodec !== "none")
      const hasAudio = Boolean(f.acodec && f.acodec !== "none")
      if (filter === "video") return hasVideo
      if (filter === "audio") return !hasVideo && hasAudio
      return hasVideo || hasAudio
    })

    return [...list].sort((a, b) => {
      const ha = getHeight(a.resolution || "")
      const hb = getHeight(b.resolution || "")
      if (hb !== ha) return hb - ha
      return (b.filesize || 0) - (a.filesize || 0)
    })
  }, [formats, filter])

  if (!formats || formats.length === 0) return null

  return (
    <section
      aria-label="Stream inspector"
      className="surface-quiet overflow-hidden rounded-xl"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="text-sm font-medium text-foreground">
            All streams
          </span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {formats.length}
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-1 sm:px-5 sm:pb-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-secondary p-1">
              {(["all", "video", "audio"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  aria-pressed={filter === tab}
                  className={`min-h-[28px] rounded-md px-3 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    filter === tab
                      ? "bg-background text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Video-only streams automatically mux with best audio.
            </p>
          </div>

          <div className="max-h-80 overflow-x-auto overflow-y-auto rounded-lg bg-background">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-secondary text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">Resolution</th>
                  <th className="px-3 py-2 font-medium">Ext</th>
                  <th className="hidden px-3 py-2 font-medium sm:table-cell">
                    Codec
                  </th>
                  <th className="px-3 py-2 text-right font-medium">Size</th>
                  <th className="px-3 py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f, idx) => {
                  const isAudioOnly = !f.vcodec || f.vcodec === "none"
                  const codecLabel = isAudioOnly
                    ? f.acodec || "audio"
                    : f.vcodec?.split(".")[0] || "video"
                  return (
                    <tr
                      key={f.formatId}
                      className={`transition-colors hover:bg-secondary/60 ${
                        idx % 2 === 1 ? "bg-card/45" : ""
                      }`}
                    >
                      <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                        {f.formatId}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs tabular-nums text-foreground">
                        {isAudioOnly ? "Audio" : f.resolution}
                        {f.fps ? ` · ${f.fps}fps` : ""}
                      </td>
                      <td className="px-3 py-2 font-mono uppercase text-muted-foreground">
                        {f.ext}
                      </td>
                      <td className="hidden px-3 py-2 font-mono text-muted-foreground sm:table-cell">
                        {codecLabel}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
                        {formatBytes(f.filesize)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isDownloading}
                          onClick={() =>
                            onDownload({
                              url: videoUrl,
                              formatId: f.formatId,
                              format: isAudioOnly ? "audio" : "video",
                              quality: isAudioOnly ? "audio" : f.resolution,
                              suffix: `(${f.formatId})`,
                            })
                          }
                          className="h-7 bg-secondary px-2.5 text-xs hover:bg-primary hover:text-primary-foreground"
                        >
                          <Download className="mr-1 h-3 w-3" aria-hidden="true" />
                          Get
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
