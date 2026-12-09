"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  ImageDown,
  User,
} from "lucide-react"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { VideoService } from "@/services/video.service"
import type { VideoInfo } from "@/types/video.types"

interface VideoPreviewProps {
  video: VideoInfo
  videoUrl: string
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00"
  const totalSeconds = Math.floor(seconds)
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  const paddedSecs = secs.toString().padStart(2, "0")
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${paddedSecs}`
  }
  return `${mins}:${paddedSecs}`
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

export function VideoPreview({ video, videoUrl }: VideoPreviewProps) {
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
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="surface-elevated flex h-full flex-col overflow-hidden rounded-2xl"
    >
      <div className="p-5 sm:p-6">
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
          <img
            src={video.thumbnail}
            alt={`Thumbnail for ${video.title}`}
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span className="absolute right-2.5 bottom-2.5 rounded-md bg-black/80 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
            {formatDuration(video.duration)}
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <h2 className="line-clamp-2 text-xl font-bold leading-snug tracking-[-0.02em] text-foreground sm:text-2xl">
            {video.title}
          </h2>

          <dl className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <dd className="font-medium text-foreground">
                {video.author || "Unknown Channel"}
              </dd>
            </div>
            {formattedViews && (
              <div className="flex items-center gap-1.5 tabular-nums">
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <dd>{formattedViews}</dd>
              </div>
            )}
            {formattedDate && (
              <div className="flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <dd>{formattedDate}</dd>
              </div>
            )}
          </dl>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadThumbnail}
              className="h-9 gap-1.5 px-3 text-xs font-medium"
            >
              <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
              Save Thumbnail
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyUrl}
              className="h-9 gap-1.5 px-3 text-xs font-medium"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>

            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open on YouTube
            </a>
          </div>

          {video.description && (
            <div className="border-t border-border pt-3">
              <button
                type="button"
                onClick={() => setShowDescription((prev) => !prev)}
                aria-expanded={showDescription}
                className="flex w-full items-center justify-between text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
              >
                <span>Video description</span>
                {showDescription ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              {showDescription && (
                <p className="mt-2.5 max-h-44 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                  {video.description}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.article>
  )
}
