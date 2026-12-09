import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import type { VideoInfo } from "@/types/video.types"

interface VideoPreviewProps {
  video: VideoInfo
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

export function VideoPreview({ video }: VideoPreviewProps) {
  const formattedViews = formatViewCount(video.viewCount)

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="h-full"
    >
      <Card className="h-full overflow-hidden border-0 bg-white/80 shadow-2xl backdrop-blur-3xl">
        <CardContent className="p-6">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-gray-100 shadow-lg">
            <img
              src={video.thumbnail}
              alt={video.title}
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
            <span className="absolute right-3 bottom-3 rounded-lg bg-black/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              {formatDuration(video.duration)}
            </span>
          </div>

          <div className="mt-6 space-y-3">
            <h2 className="line-clamp-2 text-2xl font-bold leading-tight tracking-tight text-gray-900">
              {video.title}
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-600">
                {video.author || "Unknown Channel"}
              </span>
              {formattedViews && (
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                  {formattedViews}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
