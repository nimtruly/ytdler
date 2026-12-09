"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Download, FileAudio, FileVideo } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import type { DownloadRequest, VideoInfo } from "@/types/video.types"

interface DownloadPanelProps {
  videoUrl: string
  videoData?: VideoInfo | null
  onDownload: (request: DownloadRequest) => void
  isDownloading: boolean
}

const STANDARD_QUALITIES = [
  { label: "16K Ultra HD (8640p)", value: "8640p", height: 8640 },
  { label: "8K Ultra HD (4320p)", value: "4320p", height: 4320 },
  { label: "4K Ultra HD (2160p)", value: "2160p", height: 2160 },
  { label: "2K Quad HD (1440p)", value: "1440p", height: 1440 },
  { label: "1080p Full HD", value: "1080p", height: 1080 },
  { label: "720p HD", value: "720p", height: 720 },
  { label: "480p SD", value: "480p", height: 480 },
  { label: "360p SD", value: "360p", height: 360 },
  { label: "240p SD", value: "240p", height: 240 },
  { label: "144p SD", value: "144p", height: 144 },
]

const VIDEO_CONTAINERS = ["mp4", "mkv", "webm"] as const
const AUDIO_FORMATS = ["mp3", "m4a", "opus", "wav"] as const

function getHeight(res: string): number {
  const match = res.match(/(\d+)x(\d+)/)
  if (match) return parseInt(match[2], 10)
  const h = parseInt(res, 10)
  return isNaN(h) ? 0 : h
}

function getResolutionLabel(h: number): string {
  if (h >= 8640) return `${h}p / 16K`
  if (h >= 4320) return `${h}p / 8K`
  if (h >= 2160) return `${h}p / 4K`
  if (h >= 1440) return `${h}p / 2K`
  if (h >= 1080) return `${h}p Full HD`
  if (h >= 720) return `${h}p HD`
  return `${h}p`
}

function getShortHeightSuffix(h: number): string {
  if (h >= 8640) return "(16K)"
  if (h >= 4320) return "(8K)"
  if (h >= 2160) return "(4K)"
  if (h >= 1440) return "(1440p)"
  return `(${h}p)`
}

function formatBytes(bytes?: number): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function DownloadPanel({
  videoUrl,
  videoData,
  onDownload,
  isDownloading,
}: DownloadPanelProps) {
  const [format, setFormat] = useState<"video" | "audio">("video")
  const [quality, setQuality] = useState("best")
  const [videoContainer, setVideoContainer] = useState<string>("mp4")
  const [audioFormat, setAudioFormat] = useState<string>("mp3")

  const { maxHeight, availableQualities, sizeByHeight, bestAudioSize } =
    useMemo(() => {
      const formats = videoData?.formats || []
      const videoFormats = formats.filter(
        (f) => f.vcodec && f.vcodec !== "none",
      )
      const audioFormats = formats.filter(
        (f) => (!f.vcodec || f.vcodec === "none") && f.acodec && f.acodec !== "none",
      )

      const bestAudio = audioFormats.reduce(
        (acc, f) => Math.max(acc, f.filesize || 0),
        0,
      )

      const map = new Map<number, number>()
      let max = 0
      for (const f of videoFormats) {
        const h = getHeight(f.resolution || "")
        if (h > max) max = h
        if (h > 0 && f.filesize) {
          const prev = map.get(h) || 0
          if (f.filesize > prev) map.set(h, f.filesize)
        }
      }

      const resolvedMax = max > 0 ? max : 1080
      return {
        maxHeight: resolvedMax,
        availableQualities: STANDARD_QUALITIES.filter(
          (q) => q.height <= resolvedMax,
        ),
        sizeByHeight: map,
        bestAudioSize: bestAudio,
      }
    }, [videoData?.formats])

  const estimatedSize = useMemo(() => {
    if (format === "audio") {
      return formatBytes(bestAudioSize || undefined)
    }
    const targetHeight =
      quality === "best" || quality === "highest"
        ? maxHeight
        : parseInt(quality, 10)
    const videoBytes = sizeByHeight.get(targetHeight)
    if (!videoBytes) return null
    return formatBytes(videoBytes + bestAudioSize)
  }, [format, quality, maxHeight, sizeByHeight, bestAudioSize])

  const handleDownload = () => {
    let suffix: string
    if (format === "audio") {
      suffix = `(${quality || "320kbps"})`
    } else if (quality === "best" || quality === "highest") {
      suffix = getShortHeightSuffix(maxHeight)
    } else {
      suffix = `(${quality})`
    }

    onDownload({
      url: videoUrl,
      format,
      quality,
      container: format === "video" ? videoContainer : undefined,
      audioFormat: format === "audio" ? audioFormat : undefined,
      suffix,
    })
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: 0.04 }}
      aria-labelledby="download-options-heading"
      className="surface-elevated flex h-full flex-col rounded-2xl p-5 sm:p-6"
    >
      <div className="flex items-center justify-between border-b border-border pb-4">
        <h2
          id="download-options-heading"
          className="text-lg font-bold tracking-[-0.01em] text-foreground"
        >
          Export Settings
        </h2>
        {estimatedSize && (
          <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground">
            ~{estimatedSize}
          </span>
        )}
      </div>

      <div className="mt-5 flex-1 space-y-5">
        {/* Format Toggle */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Media Type
          </Label>
          <div
            className="grid grid-cols-2 gap-3"
            role="radiogroup"
            aria-label="Download media type"
          >
            <button
              type="button"
              role="radio"
              aria-checked={format === "video"}
              onClick={() => {
                setFormat("video")
                setQuality("best")
              }}
              className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                format === "video"
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              <FileVideo className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold">Video</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={format === "audio"}
              onClick={() => {
                setFormat("audio")
                setQuality("320kbps")
              }}
              className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                format === "audio"
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              <FileAudio className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold">Audio Only</span>
            </button>
          </div>
        </div>

        {/* Quality Select */}
        <div className="space-y-2">
          <Label
            htmlFor="quality-select"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Quality
          </Label>
          <Select value={quality} onValueChange={setQuality}>
            <SelectTrigger id="quality-select" className="h-11 text-sm">
              <SelectValue placeholder="Select quality" />
            </SelectTrigger>
            <SelectContent>
              {format === "video" ? (
                <>
                  <SelectItem value="best">
                    Best Available ({getResolutionLabel(maxHeight)})
                  </SelectItem>
                  {availableQualities.map((q) => {
                    const est = sizeByHeight.get(q.height)
                    const estText = est
                      ? ` · ~${formatBytes(est + bestAudioSize)}`
                      : ""
                    return (
                      <SelectItem key={q.value} value={q.value}>
                        {q.label}
                        {estText}
                      </SelectItem>
                    )
                  })}
                </>
              ) : (
                <>
                  <SelectItem value="320kbps">320 kbps (High Quality)</SelectItem>
                  <SelectItem value="128kbps">128 kbps (Standard)</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Container / Audio Format */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {format === "video" ? "Container" : "Audio Format"}
          </Label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Output container">
            {(format === "video" ? VIDEO_CONTAINERS : AUDIO_FORMATS).map(
              (ext) => {
                const active =
                  format === "video"
                    ? videoContainer === ext
                    : audioFormat === ext
                return (
                  <button
                    key={ext}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() =>
                      format === "video"
                        ? setVideoContainer(ext)
                        : setAudioFormat(ext)
                    }
                    className={`min-h-[36px] rounded-lg border px-3.5 text-xs font-semibold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                    }`}
                  >
                    .{ext}
                  </button>
                )
              },
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 border-t border-border pt-5">
        <Button
          type="button"
          size="lg"
          className="h-12 w-full text-base font-semibold"
          onClick={handleDownload}
          loading={isDownloading}
        >
          {!isDownloading && (
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Download {format === "video" ? videoContainer.toUpperCase() : audioFormat.toUpperCase()}
        </Button>
      </div>
    </motion.section>
  )
}
