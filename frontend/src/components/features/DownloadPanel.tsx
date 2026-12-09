"use client"

import { useMemo, useState } from "react"
import {
  ChevronDown,
  Download,
  FileAudio,
  FileVideo,
  Gauge,
  Scissors,
  Subtitles,
  WifiOff,
} from "lucide-react"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { formatTimecode } from "@/components/features/ClipTimeline"
import { DownloadProgressBar } from "@/components/features/DownloadProgressBar"
import { VideoService } from "@/services/video.service"
import type {
  DownloadJobProgress,
  DownloadRequest,
  ServerlessStream,
  VideoFormat,
  VideoInfo,
} from "@/types/video.types"

interface DownloadPanelProps {
  videoUrl: string
  videoData?: VideoInfo | null
  initialFormat?: "video" | "audio"
  trimEnabled: boolean
  startSec: number
  endSec: number
  onToggleTrim: (enabled: boolean) => void
  onChangeRange: (start: number, end: number) => void
  onDownload: (request: DownloadRequest) => void
  isDownloading: boolean
  jobProgress?: DownloadJobProgress | null
  onDismissProgress?: () => void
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

function getStreamBitrateKbps(f: VideoFormat, kind: "video" | "audio"): number {
  if (kind === "audio") {
    return Math.round(f.abr || f.tbr || 0)
  }
  return Math.round(f.vbr || f.tbr || 0)
}

function formatCodecBadge(codec?: string): string {
  if (!codec || codec === "none") return ""
  const lower = codec.toLowerCase()
  if (lower.startsWith("av01")) return "AV1"
  if (lower.startsWith("vp9") || lower.startsWith("vp09")) return "VP9"
  if (lower.startsWith("avc1") || lower.startsWith("h264")) return "H.264"
  if (lower.startsWith("mp4a")) return "AAC"
  if (lower.startsWith("opus")) return "Opus"
  return codec.split(".")[0].toUpperCase()
}

function formatBitrateLabel(kbps: number): string {
  if (kbps <= 0) return "Auto"
  if (kbps >= 1000) return `${(kbps / 1000).toFixed(2)} Mbps`
  return `${kbps} kbps`
}

function parseStampToSeconds(stamp: string): number | null {
  const trimmed = stamp.trim()
  if (!trimmed) return null
  if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10)
  const parts = trimmed.split(":")
  if (parts.length < 2 || parts.length > 3) return null
  if (!parts.every((p) => /^\d+$/.test(p))) return null
  const nums = parts.map((p) => parseInt(p, 10))
  if (parts.length === 2) {
    const [m, s] = nums
    return s < 60 ? m * 60 + s : null
  }
  const [h, m, s] = nums
  return m < 60 && s < 60 ? h * 3600 + m * 60 + s : null
}

export function DownloadPanel({
  videoUrl,
  videoData,
  initialFormat = "video",
  trimEnabled,
  startSec,
  endSec,
  onToggleTrim,
  onChangeRange,
  onDownload,
  isDownloading,
  jobProgress,
  onDismissProgress,
}: DownloadPanelProps) {
  const [format, setFormat] = useState<"video" | "audio">(initialFormat)
  const [quality, setQuality] = useState(
    initialFormat === "audio" ? "320kbps" : "best",
  )
  const [videoContainer, setVideoContainer] = useState<string>("mp4")
  const [audioFormat, setAudioFormat] = useState<string>("mp3")
  const [customBitrateEnabled, setCustomBitrateEnabled] = useState(false)
  const [selectedVideoFormatId, setSelectedVideoFormatId] = useState<string>("auto")
  const [selectedAudioFormatId, setSelectedAudioFormatId] = useState<string>("auto")
  const [directExpanded, setDirectExpanded] = useState(
    Boolean(videoData?.backendOffline),
  )
  const [startInput, setStartInput] = useState<string | null>(null)
  const isBackendOffline = Boolean(videoData?.backendOffline)
  const [endInput, setEndInput] = useState<string | null>(null)
  const [trimError, setTrimError] = useState<string | null>(null)

  const subtitles = videoData?.subtitles || []
  const [subLang, setSubLang] = useState<string>(
    () =>
      subtitles.find((s) => s.lang.startsWith("en"))?.lang ||
      subtitles[0]?.lang ||
      "",
  )
  const [embedSubs, setEmbedSubs] = useState(false)

  const maxDuration = Math.max(1, Math.floor(videoData?.duration || 0))
  const displayedStart = startInput ?? formatTimecode(startSec)
  const displayedEnd = endInput ?? formatTimecode(endSec)

  const {
    maxHeight,
    availableQualities,
    sizeByHeight,
    bestAudioSize,
    allVideoStreams,
    allAudioStreams,
  } = useMemo(() => {
    const formats = videoData?.formats || []
    const videoFormats = formats
      .filter((f) => f.vcodec && f.vcodec !== "none")
      .sort((a, b) => {
        const hDiff = getHeight(b.resolution || "") - getHeight(a.resolution || "")
        if (hDiff !== 0) return hDiff
        return getStreamBitrateKbps(b, "video") - getStreamBitrateKbps(a, "video")
      })
    const audioFormats = formats
      .filter(
        (f) =>
          (!f.vcodec || f.vcodec === "none") && f.acodec && f.acodec !== "none",
      )
      .sort(
        (a, b) =>
          getStreamBitrateKbps(b, "audio") - getStreamBitrateKbps(a, "audio"),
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
      allVideoStreams: videoFormats,
      allAudioStreams: audioFormats,
    }
  }, [videoData?.formats])

  const filteredVideoStreams = useMemo(() => {
    if (quality === "best" || quality === "highest") {
      return allVideoStreams
    }
    const targetHeight = parseInt(quality, 10)
    if (isNaN(targetHeight) || targetHeight <= 0) return allVideoStreams
    const exact = allVideoStreams.filter(
      (f) => getHeight(f.resolution || "") === targetHeight,
    )
    return exact.length > 0 ? exact : allVideoStreams
  }, [allVideoStreams, quality])

  const activeVideoStream = useMemo(
    () =>
      customBitrateEnabled && selectedVideoFormatId !== "auto"
        ? filteredVideoStreams.find((f) => f.formatId === selectedVideoFormatId) ||
          null
        : null,
    [customBitrateEnabled, selectedVideoFormatId, filteredVideoStreams],
  )

  const activeAudioStream = useMemo(
    () =>
      customBitrateEnabled && selectedAudioFormatId !== "auto"
        ? allAudioStreams.find((f) => f.formatId === selectedAudioFormatId) ||
          null
        : null,
    [customBitrateEnabled, selectedAudioFormatId, allAudioStreams],
  )

  const estimatedSize = useMemo(() => {
    if (format === "audio") {
      const chosenBytes = activeAudioStream?.filesize || bestAudioSize
      return formatBytes(chosenBytes || undefined)
    }
    const audioBytes = activeAudioStream?.filesize ?? bestAudioSize
    if (activeVideoStream?.filesize) {
      return formatBytes(activeVideoStream.filesize + audioBytes)
    }
    const targetHeight =
      quality === "best" || quality === "highest"
        ? maxHeight
        : parseInt(quality, 10)
    const videoBytes = sizeByHeight.get(targetHeight)
    if (!videoBytes) return null
    return formatBytes(videoBytes + audioBytes)
  }, [
    format,
    quality,
    maxHeight,
    sizeByHeight,
    bestAudioSize,
    activeVideoStream,
    activeAudioStream,
  ])

  const commitStartStamp = (raw: string) => {
    setStartInput(null)
    const parsed = parseStampToSeconds(raw)
    if (parsed === null) {
      setTrimError("Use MM:SS or HH:MM:SS format.")
      return
    }
    const clamped = Math.max(0, Math.min(parsed, maxDuration - 1))
    const nextEnd = Math.max(clamped + 1, endSec)
    setTrimError(null)
    onChangeRange(clamped, Math.min(nextEnd, maxDuration))
  }

  const commitEndStamp = (raw: string) => {
    setEndInput(null)
    const parsed = parseStampToSeconds(raw)
    if (parsed === null) {
      setTrimError("Use MM:SS or HH:MM:SS format.")
      return
    }
    const clamped = Math.max(1, Math.min(parsed, maxDuration))
    const nextStart = Math.min(startSec, clamped - 1)
    setTrimError(null)
    onChangeRange(Math.max(0, nextStart), clamped)
  }

  const handleDownload = () => {
    setTrimError(null)
    const activeStart = startInput ?? formatTimecode(startSec)
    const activeEnd = endInput ?? formatTimecode(endSec)

    if (trimEnabled) {
      const s = parseStampToSeconds(activeStart)
      const e = parseStampToSeconds(activeEnd)
      if (s === null || e === null) {
        setTrimError("Use MM:SS or HH:MM:SS format for clip start and end.")
        return
      }
      if (e <= s) {
        setTrimError("Clip end time must be after start time.")
        return
      }
    }

    const chosenVideoId =
      format === "video" && activeVideoStream
        ? activeVideoStream.formatId
        : undefined
    const chosenAudioId = activeAudioStream
      ? activeAudioStream.formatId
      : undefined

    let suffix: string
    if (format === "audio") {
      const abr = activeAudioStream
        ? getStreamBitrateKbps(activeAudioStream, "audio")
        : 0
      suffix = abr > 0 ? `(${abr}kbps)` : `(${quality || "320kbps"})`
    } else if (activeVideoStream) {
      const h = getHeight(activeVideoStream.resolution || "")
      const vbr = getStreamBitrateKbps(activeVideoStream, "video")
      const hTag = h > 0 ? `${h}p` : "Video"
      suffix = vbr > 0 ? `(${hTag} ${vbr}kbps)` : `(${hTag})`
    } else if (quality === "best" || quality === "highest") {
      suffix = getShortHeightSuffix(maxHeight)
    } else {
      suffix = `(${quality})`
    }

    onDownload({
      url: videoUrl,
      formatId: chosenVideoId,
      audioFormatId: chosenAudioId,
      format,
      quality,
      container: format === "video" ? videoContainer : undefined,
      audioFormat: format === "audio" ? audioFormat : undefined,
      startTime: trimEnabled ? activeStart.trim() : undefined,
      endTime: trimEnabled ? activeEnd.trim() : undefined,
      subLang:
        format === "video" && embedSubs && subLang ? subLang : undefined,
      embedSubs: format === "video" && embedSubs && Boolean(subLang),
      suffix,
    })
  }

  const handleSubtitleDownload = (subFmt: "srt" | "vtt") => {
    if (!subLang) return
    const url = VideoService.getSubtitlesUrl(videoUrl, subLang, subFmt)
    VideoService.triggerBrowserDownload(url)
    toast.success(`Downloading ${subLang.toUpperCase()} captions (.${subFmt})...`)
  }

  const directStreams = useMemo<ServerlessStream[]>(() => {
    if (videoData?.serverlessStreams && videoData.serverlessStreams.length > 0) {
      return videoData.serverlessStreams
    }
    const formats = videoData?.formats || []
    const list: ServerlessStream[] = []
    for (const f of formats) {
      const itag = Number(f.formatId)
      if (!Number.isInteger(itag) || itag <= 0) continue
      const hasV = Boolean(f.vcodec && f.vcodec !== "none")
      const hasA = Boolean(f.acodec && f.acodec !== "none")
      if (!hasV && !hasA) continue
      const kind: ServerlessStream["kind"] =
        hasV && hasA ? "muxed" : hasV ? "video-only" : "audio-only"
      const h = getHeight(f.resolution || "")
      list.push({
        itag,
        ext: f.ext,
        resolution: kind === "audio-only" ? "audio" : h > 0 ? `${h}p` : f.resolution,
        kind,
        codec: formatCodecBadge(hasV ? f.vcodec : f.acodec) || f.ext.toUpperCase(),
        bitrateKbps: getStreamBitrateKbps(f, kind === "audio-only" ? "audio" : "video") || undefined,
        filesize: f.filesize,
        fps: f.fps,
      })
    }
    list.sort((a, b) => {
      const rank = { muxed: 0, "video-only": 1, "audio-only": 2 }
      if (rank[a.kind] !== rank[b.kind]) return rank[a.kind] - rank[b.kind]
      const hA = parseInt(a.resolution, 10) || 0
      const hB = parseInt(b.resolution, 10) || 0
      if (hA !== hB) return hB - hA
      return (b.bitrateKbps || 0) - (a.bitrateKbps || 0)
    })
    return list
  }, [videoData?.serverlessStreams, videoData?.formats])

  const handleDirectStreamDownload = (stream: ServerlessStream) => {
    const baseTitle = videoData?.title || "video"
    const tag =
      stream.kind === "muxed"
        ? `${stream.resolution} muxed`
        : stream.kind === "video-only"
          ? `${stream.resolution} video-only`
          : `${stream.bitrateKbps ? `${stream.bitrateKbps}kbps ` : ""}audio-only`

    if (isBackendOffline && videoData?.id) {
      const dlUrl = VideoService.getServerlessDownloadUrl(
        videoData.id,
        stream.itag,
        `${baseTitle} (${tag})`,
      )
      VideoService.triggerBrowserDownload(dlUrl)
      toast.success(`Starting direct ${tag} download...`)
      return
    }

    if (stream.kind === "audio-only") {
      onDownload({
        url: videoUrl,
        format: "audio",
        audioFormatId: String(stream.itag),
        audioFormat: stream.ext === "webm" ? "opus" : "m4a",
        suffix: `(${tag})`,
      })
    } else if (stream.kind === "muxed") {
      onDownload({
        url: videoUrl,
        format: "video",
        formatId: String(stream.itag),
        container: stream.ext === "webm" ? "webm" : "mp4",
        suffix: `(${tag})`,
      })
    } else if (videoData?.id) {
      // Unmuxed video-only direct stream via serverless proxy (preserves exact video-only stream)
      const dlUrl = VideoService.getServerlessDownloadUrl(
        videoData.id,
        stream.itag,
        `${baseTitle} (${tag})`,
      )
      VideoService.triggerBrowserDownload(dlUrl)
      toast.success(`Downloading ${tag} stream...`)
    }
  }

  const directOutputsBlock = directStreams.length > 0 && (
    <div
      className={`rounded-xl bg-secondary/70 p-3.5 ${
        isBackendOffline ? "mb-5" : "mt-4"
      }`}
    >
      <button
        type="button"
        onClick={() => setDirectExpanded((v) => !v)}
        aria-expanded={directExpanded || isBackendOffline}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <div>
          <span className="text-sm font-medium text-foreground">
            {isBackendOffline
              ? "Serverless direct downloads"
              : "Direct & unmuxed formats"}
          </span>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            360p muxed (with audio), video-only (no audio), and audio-only streams
          </p>
        </div>
        {!isBackendOffline && (
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              directExpanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        )}
      </button>

      {(directExpanded || isBackendOffline) && (
        <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
          {directStreams.map((stream) => {
            const size = formatBytes(stream.filesize)
            const kindLabel =
              stream.kind === "muxed"
                ? "Muxed · Video + Audio"
                : stream.kind === "video-only"
                  ? "Video only · No audio"
                  : "Audio only"
            return (
              <li
                key={`${stream.kind}-${stream.itag}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-background px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-foreground">
                    <span className="font-mono">
                      {stream.kind === "audio-only"
                        ? stream.bitrateKbps
                          ? `${stream.bitrateKbps} kbps`
                          : "Audio"
                        : `${stream.resolution}${stream.fps && stream.fps > 30 ? stream.fps : ""}`}
                    </span>
                    <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                      .{stream.ext}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {stream.codec}
                    </span>
                    {size && (
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        ~{size}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {kindLabel}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDirectStreamDownload(stream)}
                  className="h-8 shrink-0 gap-1 rounded-lg bg-secondary px-2.5 text-xs hover:bg-primary hover:text-primary-foreground"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Save
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )

  return (
    <section
      aria-labelledby="download-options-heading"
      className="sheet-elevated flex h-full flex-col rounded-[26px] p-5 sm:p-6"
    >
      <div className="flex items-baseline justify-between pb-4">
        <h2
          id="download-options-heading"
          className="font-display text-lg font-bold text-foreground"
        >
          Export
        </h2>
        {estimatedSize && !isBackendOffline && (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            ~{estimatedSize}
          </span>
        )}
      </div>

      {isBackendOffline && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl bg-secondary/80 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
          <span>
            High-quality muxing server is temporarily offline. Direct 360p muxed,
            video-only, and audio-only downloads are active via serverless mode.
          </span>
        </div>
      )}

      {isBackendOffline && directOutputsBlock}

      <div className={`flex-1 space-y-5 ${isBackendOffline ? "opacity-50 pointer-events-none select-none" : ""}`}>
        {/* Media Type */}
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground">
            Format
          </Label>
          <div
            className="grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1"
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
                setSelectedVideoFormatId("auto")
              }}
              className={`flex min-h-[40px] items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                format === "video"
                  ? "bg-background text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileVideo className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Video</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={format === "audio"}
              onClick={() => {
                setFormat("audio")
                setQuality("320kbps")
                setSelectedVideoFormatId("auto")
              }}
              className={`flex min-h-[40px] items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                format === "audio"
                  ? "bg-background text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileAudio className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Audio</span>
            </button>
          </div>
        </div>

        {/* Quality */}
        <div className="space-y-2">
          <Label
            htmlFor="quality-select"
            className="text-xs font-medium text-muted-foreground"
          >
            Quality
          </Label>
          <Select
            value={quality}
            onValueChange={(next) => {
              setQuality(next)
              setSelectedVideoFormatId("auto")
            }}
          >
            <SelectTrigger id="quality-select" className="h-11 text-sm">
              <SelectValue placeholder="Select quality" />
            </SelectTrigger>
            <SelectContent>
              {format === "video" ? (
                <>
                  <SelectItem value="best">
                    Best available ({getResolutionLabel(maxHeight)})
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
                  <SelectItem value="320kbps">320 kbps (High)</SelectItem>
                  <SelectItem value="128kbps">128 kbps (Standard)</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Container / Audio Format */}
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground">
            {format === "video" ? "Container" : "Audio container"}
          </Label>
          <div
            className="inline-flex flex-wrap gap-1 rounded-lg bg-secondary p-1"
            role="radiogroup"
            aria-label="Output container"
          >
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
                    className={`min-h-[34px] rounded-md px-3 font-mono text-xs font-medium uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "bg-background text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    .{ext}
                  </button>
                )
              },
            )}
          </div>
        </div>

        {/* Bitrate Selector */}
        {(allVideoStreams.length > 0 || allAudioStreams.length > 0) && (
          <div className="space-y-3 rounded-lg bg-secondary/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span className="text-sm font-medium text-foreground">
                  Custom bitrate
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={customBitrateEnabled}
                onClick={() => setCustomBitrateEnabled((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  customBitrateEnabled ? "bg-primary" : "bg-background"
                }`}
              >
                <span className="sr-only">Enable custom bitrate selection</span>
                <span
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    customBitrateEnabled
                      ? "translate-x-6 bg-primary-foreground"
                      : "translate-x-1 bg-muted-foreground"
                  }`}
                />
              </button>
            </div>

            {customBitrateEnabled && (
              <div className="space-y-2.5">
                {format === "video" && filteredVideoStreams.length > 0 && (
                  <div className="space-y-1">
                    <Label
                      htmlFor="video-bitrate-select"
                      className="text-xs text-muted-foreground"
                    >
                      Video stream bitrate
                    </Label>
                    <Select
                      value={selectedVideoFormatId}
                      onValueChange={setSelectedVideoFormatId}
                    >
                      <SelectTrigger
                        id="video-bitrate-select"
                        className="h-9 bg-background text-xs"
                      >
                        <SelectValue placeholder="Auto (Max bitrate)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">
                          Auto (Highest compatible)
                        </SelectItem>
                        {filteredVideoStreams.map((stream) => {
                          const kbps = getStreamBitrateKbps(stream, "video")
                          const h = getHeight(stream.resolution || "")
                          const resText = h > 0 ? `${h}p${stream.fps && stream.fps > 30 ? stream.fps : ""}` : stream.resolution
                          const codec = formatCodecBadge(stream.vcodec)
                          const size = formatBytes(stream.filesize)
                          return (
                            <SelectItem
                              key={stream.formatId}
                              value={stream.formatId}
                            >
                              {formatBitrateLabel(kbps)} · {resText}
                              {codec ? ` · ${codec}` : ""}
                              {size ? ` · ~${size}` : ""}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {allAudioStreams.length > 0 && (
                  <div className="space-y-1">
                    <Label
                      htmlFor="audio-bitrate-select"
                      className="text-xs text-muted-foreground"
                    >
                      {format === "audio"
                        ? "Source audio stream bitrate"
                        : "Audio track bitrate"}
                    </Label>
                    <Select
                      value={selectedAudioFormatId}
                      onValueChange={setSelectedAudioFormatId}
                    >
                      <SelectTrigger
                        id="audio-bitrate-select"
                        className="h-9 bg-background text-xs"
                      >
                        <SelectValue placeholder="Auto (Max bitrate)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">
                          Auto (Highest bitrate)
                        </SelectItem>
                        {allAudioStreams.map((stream) => {
                          const kbps = getStreamBitrateKbps(stream, "audio")
                          const codec = formatCodecBadge(stream.acodec)
                          const size = formatBytes(stream.filesize)
                          return (
                            <SelectItem
                              key={stream.formatId}
                              value={stream.formatId}
                            >
                              {formatBitrateLabel(kbps)}
                              {codec ? ` · ${codec}` : ""} ·{" "}
                              {stream.ext.toUpperCase()}
                              {size ? ` · ~${size}` : ""}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Clip Trimmer */}
        <div className="space-y-3 rounded-lg bg-secondary/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scissors className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">
                Trim clip
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={trimEnabled}
              onClick={() => {
                onToggleTrim(!trimEnabled)
                setTrimError(null)
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                trimEnabled ? "bg-primary" : "bg-background"
              }`}
            >
              <span className="sr-only">Enable clip trimming</span>
              <span
                className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  trimEnabled
                    ? "translate-x-6 bg-primary-foreground"
                    : "translate-x-1 bg-muted-foreground"
                }`}
              />
            </button>
          </div>

          {trimEnabled && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label
                    htmlFor="clip-start-time"
                    className="text-xs text-muted-foreground"
                  >
                    Start
                  </Label>
                  <input
                    id="clip-start-time"
                    type="text"
                    value={displayedStart}
                    onChange={(e) => {
                      setStartInput(e.target.value)
                      setTrimError(null)
                    }}
                    onBlur={(e) => commitStartStamp(e.target.value)}
                    placeholder="00:00"
                    className="h-9 w-full rounded-md bg-background px-3 font-mono text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="clip-end-time"
                    className="text-xs text-muted-foreground"
                  >
                    End
                  </Label>
                  <input
                    id="clip-end-time"
                    type="text"
                    value={displayedEnd}
                    onChange={(e) => {
                      setEndInput(e.target.value)
                      setTrimError(null)
                    }}
                    onBlur={(e) => commitEndStamp(e.target.value)}
                    placeholder={formatTimecode(maxDuration)}
                    className="h-9 w-full rounded-md bg-background px-3 font-mono text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
              </div>
              {trimError && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {trimError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Subtitles */}
        {subtitles.length > 0 && (
          <div className="space-y-2.5 rounded-lg bg-secondary/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Subtitles className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span className="text-sm font-medium text-foreground">
                  Captions
                </span>
              </div>
              {format === "video" && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={embedSubs}
                    onChange={(e) => setEmbedSubs(e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  Embed
                </label>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select value={subLang} onValueChange={setSubLang}>
                <SelectTrigger
                  className="h-9 flex-1 bg-background text-xs"
                  aria-label="Subtitle language"
                >
                  <SelectValue placeholder="Choose language" />
                </SelectTrigger>
                <SelectContent>
                  {subtitles.map((track) => (
                    <SelectItem key={track.lang} value={track.lang}>
                      {track.name} ({track.lang})
                      {track.isAuto ? " · Auto" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSubtitleDownload("srt")}
                  disabled={!subLang}
                  className="h-9 bg-background px-3 font-mono text-xs"
                >
                  .SRT
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSubtitleDownload("vtt")}
                  disabled={!subLang}
                  className="h-9 bg-background px-3 font-mono text-xs"
                >
                  .VTT
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 space-y-3">
        {jobProgress ? (
          <DownloadProgressBar
            progress={jobProgress}
            onRetry={handleDownload}
            onDismiss={onDismissProgress}
          />
        ) : (
          isDownloading && (
            <div
              role="status"
              aria-live="polite"
              className="fade-in space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Starting download job...</span>
                <span className="font-mono text-[11px] tabular-nums">0%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div className="progress-sweep h-full w-1/3 rounded-full bg-foreground/80" />
              </div>
            </div>
          )
        )}
        {!isBackendOffline && (
          <Button
            type="button"
            size="lg"
            className="h-12 w-full text-sm font-semibold"
            onClick={handleDownload}
            loading={isDownloading}
          >
            {!isDownloading && (
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Download{" "}
            {format === "video"
              ? videoContainer.toUpperCase()
              : audioFormat.toUpperCase()}
            {trimEnabled ? " clip" : ""}
          </Button>
        )}
        {!isBackendOffline && directOutputsBlock}
      </div>
    </section>
  )
}
