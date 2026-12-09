"use client"

import { useState } from "react"
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  ImageDown,
} from "lucide-react"
import { toast } from "react-hot-toast"
import { ClipTimeline, formatTimecode } from "@/components/features/ClipTimeline"
import { VideoService } from "@/services/video.service"
import type { VideoInfo } from "@/types/video.types"

interface VideoPreviewProps {
  video: VideoInfo
  videoUrl: string
  trimEnabled?: boolean
  startSec?: number
  endSec?: number
  onChangeRange?: (start: number, end: number) => void
}

function formatViewCount(views?: number): string | null {
  if (!views || !Number.isFinite(views)) return null
  return `${new Intl.NumberFormat("en", { notation: "compact" }).format(views)} views`
}

function formatUploadDate(raw?: string): string | null {
  if (!raw || raw.length !== 8) return null
  const year = Number(raw.slice(0, 4))
  const month = Number(raw.slice(4, 6)) - 1
  const day = Number(raw.slice(6, 8))
  const date = new Date(year, month, day)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

export function VideoPreview({
  video,
  videoUrl,
  trimEnabled = false,
  startSec = 0,
  endSec,
  onChangeRange,
}: VideoPreviewProps) {
  const [copied, setCopied] = useState(false)
  const [showDescription, setShowDescription] = useState(false)

  const formattedViews = formatViewCount(video.viewCount)
  const formattedDate = formatUploadDate(video.uploadDate)

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(videoUrl)
      setCopied(true)
      toast.success("Video URL copied")
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error("Could not copy URL")
    }
  }

  const handleDownloadThumbnail = () => {
    const thumbUrl = VideoService.getThumbnailDownloadUrl(videoUrl)
    VideoService.triggerBrowserDownload(thumbUrl)
    toast.success("Downloading HD thumbnail...")
  }

  return (
    <article className="flex flex-col space-y-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-card">
        <img
          src={video.thumbnail}
          alt={`Thumbnail for ${video.title}`}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <span className="absolute right-2.5 bottom-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-white">
          {formatTimecode(video.duration)}
        </span>
      </div>

      <ClipTimeline
        duration={video.duration}
        startSec={startSec}
        endSec={endSec ?? video.duration}
        trimEnabled={trimEnabled}
        onChangeRange={onChangeRange ?? (() => {})}
      />

      <div className="space-y-3 pt-1">
        <h2 className="line-clamp-2 text-xl font-semibold leading-snug tracking-[-0.02em] text-foreground">
          {video.title}
        </h2>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {video.author || "Unknown Channel"}
          </span>
          {formattedViews && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">{formattedViews}</span>
            </>
          )}
          {formattedDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">{formattedDate}</span>
            </>
          )}
          {video.id && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-muted-foreground">
                {video.id}
              </span>
            </>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownloadThumbnail}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ImageDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            Save thumbnail
          </button>

          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>

          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            YouTube
          </a>
        </div>

        {video.description && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowDescription((prev) => !prev)}
              aria-expanded={showDescription}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
            >
              <span>{showDescription ? "Hide description" : "Show description"}</span>
              {showDescription ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            {showDescription && (
              <p className="mt-2.5 max-h-44 overflow-y-auto rounded-lg bg-card p-3.5 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                {video.description}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
