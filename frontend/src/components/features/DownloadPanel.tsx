"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Download, FileAudio, FileVideo } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import type { VideoInfo } from "@/types/video.types"

interface DownloadPanelProps {
  videoData?: VideoInfo | null
  onDownload: (format: string, quality: string, suffix?: string) => void
  isDownloading: boolean
}

const STANDARD_QUALITIES = [
  { label: "16K Ultra HD (8640p)", value: "8640p", height: 8640 },
  { label: "8K Ultra HD (4320p)", value: "4320p", height: 4320 },
  { label: "4K Ultra HD (2160p)", value: "2160p", height: 2160 },
  { label: "2K Quad HD (1440p)", value: "1440p", height: 1440 },
  { label: "1080p (Full HD)", value: "1080p", height: 1080 },
  { label: "720p (HD)", value: "720p", height: 720 },
  { label: "480p (SD)", value: "480p", height: 480 },
  { label: "360p (SD)", value: "360p", height: 360 },
  { label: "240p (SD)", value: "240p", height: 240 },
  { label: "144p (SD)", value: "144p", height: 144 },
]

function getHeight(res: string): number {
  const match = res.match(/(\d+)x(\d+)/)
  if (match) return parseInt(match[2], 10)
  const h = parseInt(res, 10)
  return isNaN(h) ? 0 : h
}

function getResolutionLabel(h: number): string {
  if (h >= 8640) return `${h}p / 16K Ultra HD`
  if (h >= 4320) return `${h}p / 8K Ultra HD`
  if (h >= 2160) return `${h}p / 4K Ultra HD`
  if (h >= 1440) return `${h}p / 2K Quad HD`
  if (h >= 1080) return `${h}p / Full HD`
  if (h >= 720) return `${h}p / HD`
  if (h >= 360) return `${h}p / SD`
  return `${h}p`
}

function getShortHeightSuffix(h: number): string {
  if (h >= 8640) return "(16K)"
  if (h >= 4320) return "(8K)"
  if (h >= 2160) return "(4K)"
  if (h >= 1440) return "(1440p)"
  return `(${h}p)`
}

export function DownloadPanel({
  videoData,
  onDownload,
  isDownloading,
}: DownloadPanelProps) {
  const [format, setFormat] = useState<"video" | "audio">("video")
  const [quality, setQuality] = useState("best")

  const { maxHeight, availableQualities } = useMemo(() => {
    const heights =
      videoData?.formats
        ?.filter((f) => f.vcodec && f.vcodec !== "none")
        ?.map((f) => getHeight(f.resolution || "")) || []
    const max = heights.length > 0 ? Math.max(...heights) : 1080
    return {
      maxHeight: max,
      availableQualities: STANDARD_QUALITIES.filter((q) => q.height <= max),
    }
  }, [videoData?.formats])

  const handleDownload = () => {
    let suffix: string
    if (format === "audio") {
      suffix = `(${quality || "320kbps"})`
    } else if (quality === "best" || quality === "highest") {
      suffix = getShortHeightSuffix(maxHeight)
    } else {
      suffix = `(${quality})`
    }
    onDownload(format, quality, suffix)
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, delay: 0.05 }}
      className="h-full"
    >
      <Card className="h-full border-0 bg-white/85 shadow-2xl backdrop-blur-xl">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl font-bold">Download Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="space-y-4">
            <Label className="text-base font-semibold text-gray-700">
              Format
            </Label>
            <div className="grid grid-cols-2 gap-4" role="radiogroup" aria-label="Download format">
              <button
                type="button"
                role="radio"
                aria-checked={format === "video"}
                onClick={() => {
                  setFormat("video")
                  setQuality("best")
                }}
                className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition-all hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  format === "video"
                    ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20"
                    : "border-gray-100 bg-white hover:border-emerald-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-full p-2 ${format === "video" ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-500"}`}
                  >
                    <FileVideo className="h-5 w-5" />
                  </div>
                  <span
                    className={`font-semibold ${format === "video" ? "text-emerald-900" : "text-gray-600"}`}
                  >
                    Video
                  </span>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={format === "audio"}
                onClick={() => {
                  setFormat("audio")
                  setQuality("320kbps")
                }}
                className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition-all hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  format === "audio"
                    ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20"
                    : "border-gray-100 bg-white hover:border-emerald-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-full p-2 ${format === "audio" ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-500"}`}
                  >
                    <FileAudio className="h-5 w-5" />
                  </div>
                  <span
                    className={`font-semibold ${format === "audio" ? "text-emerald-900" : "text-gray-600"}`}
                  >
                    Audio
                  </span>
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <Label className="text-base font-semibold text-gray-700">
              Quality
            </Label>
            <Select value={quality} onValueChange={setQuality}>
              <SelectTrigger className="h-16 text-lg">
                <SelectValue placeholder="Select quality" />
              </SelectTrigger>
              <SelectContent>
                {format === "video" ? (
                  <>
                    <SelectItem value="best">Best Available (Auto)</SelectItem>
                    <SelectItem value="highest">
                      Highest Quality ({getResolutionLabel(maxHeight)})
                    </SelectItem>
                    {availableQualities.map((q) => (
                      <SelectItem key={q.value} value={q.value}>
                        {q.label}
                      </SelectItem>
                    ))}
                  </>
                ) : (
                  <>
                    <SelectItem value="320kbps">
                      320kbps (High Quality)
                    </SelectItem>
                    <SelectItem value="128kbps">128kbps (Standard)</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
          </div>

          <Button
            size="lg"
            className="h-16 w-full text-xl shadow-xl shadow-emerald-200"
            onClick={handleDownload}
            loading={isDownloading}
          >
            {!isDownloading && <Download className="mr-2 h-6 w-6" />}
            Download {format === "video" ? "Video" : "Audio"}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  )
}
