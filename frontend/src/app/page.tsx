"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { ArrowLeft } from "lucide-react"
import { toast } from "react-hot-toast"
import { AppHeader, type WorkspaceMode } from "@/components/features/AppHeader"
import {
  HeroSection,
  type PreferredPreset,
} from "@/components/features/HeroSection"
import { SiteFooter } from "@/components/features/SiteFooter"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDownloadHistory } from "@/hooks/useDownloadHistory"
import { RateLimitError, VideoService } from "@/services/video.service"
import type {
  DownloadJobProgress,
  DownloadRequest,
  HistoryItem,
  VideoInfo,
} from "@/types/video.types"

const loadVideoPreview = () =>
  import("@/components/features/VideoPreview").then((m) => m.VideoPreview)
const loadDownloadPanel = () =>
  import("@/components/features/DownloadPanel").then((m) => m.DownloadPanel)
const loadFormatsTable = () =>
  import("@/components/features/FormatsTable").then((m) => m.FormatsTable)
const loadBatchQueue = () =>
  import("@/components/features/BatchQueue").then((m) => m.BatchQueue)

const VideoPreview = dynamic(loadVideoPreview, {
  loading: () => <Skeleton className="h-[380px] w-full rounded-[26px]" />,
})

const DownloadPanel = dynamic(loadDownloadPanel, {
  loading: () => <Skeleton className="h-[380px] w-full rounded-[26px]" />,
})

const FormatsTable = dynamic(loadFormatsTable)
const BatchQueue = dynamic(loadBatchQueue, {
  loading: () => <Skeleton className="h-[320px] w-full rounded-[26px]" />,
})
const RateLimitNotice = dynamic(() =>
  import("@/components/features/RateLimitNotice").then(
    (m) => m.RateLimitNotice,
  ),
)
const RecentHistory = dynamic(() =>
  import("@/components/features/RecentHistory").then((m) => m.RecentHistory),
)

function updateBrowserUrl(params: { v?: string | null; mode?: WorkspaceMode }) {
  if (typeof window === "undefined") return
  const next = new URL(window.location.href)
  if (params.mode === "batch") {
    next.searchParams.set("mode", "batch")
    next.searchParams.delete("v")
  } else {
    next.searchParams.delete("mode")
    if (params.v) {
      next.searchParams.set("v", params.v)
    } else {
      next.searchParams.delete("v")
    }
  }
  const relative = `${next.pathname}${next.search}`
  if (relative !== `${window.location.pathname}${window.location.search}`) {
    window.history.pushState({}, "", relative)
  }
}

export default function Home() {
  const [mode, setMode] = useState<WorkspaceMode>("single")
  const [videoUrl, setVideoUrl] = useState("")
  const [videoData, setVideoData] = useState<VideoInfo | null>(null)
  const [initialFormat, setInitialFormat] = useState<"video" | "audio">("video")
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [step, setStep] = useState<"hero" | "result">("hero")
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")
  const [rateLimit, setRateLimit] = useState<{
    message: string
    retryAfter: number
  } | null>(null)

  const [trimEnabled, setTrimEnabled] = useState(false)
  const [clipStartSec, setClipStartSec] = useState(0)
  const [clipEndSec, setClipEndSec] = useState(0)
  const [jobProgress, setJobProgress] = useState<DownloadJobProgress | null>(null)
  const sseCleanupRef = useRef<(() => void) | null>(null)

  const { items: historyItems, addHistoryItem, removeHistoryItem, clearHistory } =
    useDownloadHistory()

  const prefetchResultChunks = useCallback(() => {
    void loadVideoPreview()
    void loadDownloadPanel()
    void loadFormatsTable()
  }, [])

  const applyLoadedVideo = useCallback(
    (
      url: string,
      data: VideoInfo,
      syncUrl: boolean,
      preset?: PreferredPreset,
    ) => {
      setVideoData(data)
      setVideoUrl(url)
      setMode("single")
      setStep("result")
      setIsHistoryOpen(false)
      setInitialFormat(preset === "audio" ? "audio" : "video")
      setTrimEnabled(preset === "clip")
      setClipStartSec(0)
      setClipEndSec(Math.max(1, Math.floor(data.duration || 0)))
      setStatusMessage(`Loaded ${data.title}`)
      if (syncUrl && data.id) {
        updateBrowserUrl({ v: data.id, mode: "single" })
      }
      if (preset === "thumbnail") {
        VideoService.triggerBrowserDownload(
          VideoService.getThumbnailDownloadUrl(url),
        )
        toast.success("Downloading HD thumbnail...")
      }
    },
    [],
  )

  const handleBack = useCallback((syncUrl: boolean = true) => {
    sseCleanupRef.current?.()
    sseCleanupRef.current = null
    setJobProgress(null)
    setIsDownloading(false)
    setStep("hero")
    setVideoData(null)
    setVideoUrl("")
    setTrimEnabled(false)
    setStatusMessage("Returned to URL input.")
    if (syncUrl) {
      updateBrowserUrl({ v: null, mode: "single" })
    }
  }, [])

  const fetchVideoInfo = useCallback(
    async (
      url: string,
      syncUrl: boolean = true,
      preset?: PreferredPreset,
    ) => {
      const trimmedUrl = url.trim()
      prefetchResultChunks()
      setIsLoading(true)
      setRateLimit(null)
      setStatusMessage("Fetching video metadata...")
      const loadingToast = toast.loading("Fetching video details...")

      try {
        const data = await VideoService.getVideoInfo(trimmedUrl)
        applyLoadedVideo(trimmedUrl, data, syncUrl, preset)
        toast.dismiss(loadingToast)
        if (preset !== "thumbnail") {
          toast.success("Video ready")
        }
      } catch (error) {
        toast.dismiss(loadingToast)
        if (error instanceof RateLimitError) {
          setRateLimit({
            message: error.message,
            retryAfter: error.retryAfterSeconds,
          })
          setStatusMessage(error.message)
          toast.error(error.message)
        } else {
          const message =
            error instanceof Error
              ? error.message
              : "Failed to fetch video details. Check the URL and try again."
          setStatusMessage(message)
          toast.error(message)
        }
      } finally {
        setIsLoading(false)
      }
    },
    [applyLoadedVideo, prefetchResultChunks],
  )

  useEffect(() => {
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search)
      const urlMode = params.get("mode")
      const videoId = params.get("v")

      if (urlMode === "batch") {
        setMode("batch")
        return
      }

      setMode("single")
      if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        const canonical = `https://www.youtube.com/watch?v=${videoId}`
        void fetchVideoInfo(canonical, false)
      } else {
        handleBack(false)
      }
    }

    syncFromLocation()
    window.addEventListener("popstate", syncFromLocation)
    return () => window.removeEventListener("popstate", syncFromLocation)
  }, [fetchVideoInfo, handleBack])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isHistoryOpen) {
          setIsHistoryOpen(false)
        } else if (step === "result") {
          handleBack(true)
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isHistoryOpen, step, handleBack])

  useEffect(() => {
    return () => {
      sseCleanupRef.current?.()
    }
  }, [])

  useEffect(() => {
    const defaultTitle = "YTDLER - Online Video, Audio & Clip Downloader"
    if (
      jobProgress &&
      (jobProgress.status === "queued" ||
        jobProgress.status === "downloading" ||
        jobProgress.status === "converting")
    ) {
      document.title = `(${Math.round(jobProgress.percent)}%) Downloading - YTDLER`
    } else if (jobProgress?.status === "ready") {
      document.title = `Ready: ${jobProgress.filename || "Download"} - YTDLER`
    } else {
      document.title = defaultTitle
    }
    return () => {
      document.title = defaultTitle
    }
  }, [jobProgress])

  const handleDownload = async (request: DownloadRequest) => {
    sseCleanupRef.current?.()
    sseCleanupRef.current = null

    setIsDownloading(true)
    setRateLimit(null)
    setJobProgress({
      jobId: "pending",
      status: "queued",
      percent: 1,
      stage: "Starting download job...",
    })
    const label = request.format === "audio" ? "audio" : "video"
    setStatusMessage(`Starting ${label} download...`)

    try {
      const { jobId } = await VideoService.startDownloadJob(request)
      setJobProgress({
        jobId,
        status: "queued",
        percent: 2,
        stage: "Connected. Preparing streams...",
      })

      sseCleanupRef.current = VideoService.subscribeJobProgress(
        jobId,
        (progress) => {
          setJobProgress(progress)
          setStatusMessage(`${progress.stage} (${Math.round(progress.percent)}%)`)

          if (progress.status === "ready" && progress.downloadUrl) {
            setIsDownloading(false)
            const fileUrl = VideoService.getJobFileUrl(progress.downloadUrl)
            VideoService.triggerBrowserDownload(fileUrl, progress.filename)
            toast.success("File ready! Saving to your device.", {
              duration: 4500,
            })

            if (videoData) {
              addHistoryItem({
                videoId: videoData.id,
                url: request.url,
                title: videoData.title,
                author: videoData.author,
                thumbnail: videoData.thumbnail,
                duration: videoData.duration,
                format: request.format || "video",
                quality: request.quality || "best",
                container: request.container || request.audioFormat,
              })
            }
          } else if (progress.status === "error") {
            setIsDownloading(false)
            toast.error(progress.error || "Download failed. Please try again.")
          }
        },
        () => {
          setIsDownloading(false)
        },
      )
    } catch (error) {
      setIsDownloading(false)
      setJobProgress(null)
      if (error instanceof RateLimitError) {
        setRateLimit({
          message: error.message,
          retryAfter: error.retryAfterSeconds,
        })
        toast.error(error.message)
      } else {
        const msg =
          error instanceof Error ? error.message : "Failed to start download."
        toast.error(msg)
        setStatusMessage(msg)
      }
    }
  }

  const handleRedownloadHistory = (item: HistoryItem) => {
    const downloadUrl = VideoService.getDownloadUrl({
      url: item.url,
      format: item.format,
      quality: item.quality,
      container: item.format === "video" ? item.container : undefined,
      audioFormat: item.format === "audio" ? item.container : undefined,
    })
    VideoService.triggerBrowserDownload(downloadUrl)
    toast.success(`Re-downloading ${item.title}`)
  }

  const handleBatchSelect = (url: string, info: VideoInfo) => {
    prefetchResultChunks()
    applyLoadedVideo(url, info, true)
  }

  const handleBatchHistory = (
    url: string,
    info: VideoInfo,
    format: string,
    quality: string,
  ) => {
    addHistoryItem({
      videoId: info.id,
      url,
      title: info.title,
      author: info.author,
      thumbnail: info.thumbnail,
      duration: info.duration,
      format,
      quality,
    })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <AppHeader
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode)
          if (nextMode === "batch") {
            updateBrowserUrl({ mode: "batch" })
          } else {
            updateBrowserUrl({
              v: videoData?.id || null,
              mode: "single",
            })
            if (!videoData) setStep("hero")
          }
        }}
        historyCount={historyItems.length}
        isHistoryOpen={isHistoryOpen}
        onToggleHistory={() => setIsHistoryOpen((v) => !v)}
        onResetHome={() => {
          setMode("single")
          handleBack(true)
          setIsHistoryOpen(false)
        }}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 md:py-8"
      >
        <div role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </div>

        {rateLimit && (
          <RateLimitNotice
            message={rateLimit.message}
            retryAfterSeconds={rateLimit.retryAfter}
            onDismiss={() => setRateLimit(null)}
          />
        )}

        {isHistoryOpen && (
          <RecentHistory
            items={historyItems}
            onInspect={(url) => void fetchVideoInfo(url, true)}
            onRedownload={handleRedownloadHistory}
            onRemove={removeHistoryItem}
            onClear={clearHistory}
            onClose={() => setIsHistoryOpen(false)}
          />
        )}

        {mode === "batch" ? (
          <BatchQueue
            onSelectVideo={handleBatchSelect}
            onRecordHistory={handleBatchHistory}
          />
        ) : step === "hero" || !videoData ? (
          <>
            <HeroSection
              onVideoUrlSubmit={(url, preset) =>
                void fetchVideoInfo(url, true, preset)
              }
              onPrefetch={prefetchResultChunks}
              isLoading={isLoading}
            />
            {!isHistoryOpen && historyItems.length > 0 && (
              <RecentHistory
                inline
                items={historyItems}
                onInspect={(url) => void fetchVideoInfo(url, true)}
                onRedownload={handleRedownloadHistory}
                onRemove={removeHistoryItem}
                onClear={clearHistory}
              />
            )}
          </>
        ) : (
          <div className="result-in space-y-6">
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleBack(true)}
                className="group -ml-2 h-9 px-2.5 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft
                  className="mr-1.5 h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                New link
              </Button>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Esc to return
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-7">
                <VideoPreview
                  video={videoData}
                  videoUrl={videoUrl}
                  trimEnabled={trimEnabled}
                  startSec={clipStartSec}
                  endSec={clipEndSec}
                  onChangeRange={(s, e) => {
                    setClipStartSec(s)
                    setClipEndSec(e)
                  }}
                />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <DownloadPanel
                  key={`${videoData.id || "panel"}-${initialFormat}`}
                  videoUrl={videoUrl}
                  videoData={videoData}
                  initialFormat={initialFormat}
                  trimEnabled={trimEnabled}
                  startSec={clipStartSec}
                  endSec={clipEndSec}
                  onToggleTrim={setTrimEnabled}
                  onChangeRange={(s, e) => {
                    setClipStartSec(s)
                    setClipEndSec(e)
                  }}
                  onDownload={handleDownload}
                  isDownloading={isDownloading}
                  jobProgress={jobProgress}
                  onDismissProgress={() => setJobProgress(null)}
                />
              </div>
            </div>

            <FormatsTable
              videoUrl={videoUrl}
              formats={videoData.formats}
              onDownload={handleDownload}
              isDownloading={isDownloading}
            />
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
