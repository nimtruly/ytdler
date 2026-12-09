"use client"

import { useCallback, useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft } from "lucide-react"
import { toast } from "react-hot-toast"
import { AppHeader, type WorkspaceMode } from "@/components/features/AppHeader"
import { HeroSection } from "@/components/features/HeroSection"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDownloadHistory } from "@/hooks/useDownloadHistory"
import { VideoService } from "@/services/video.service"
import type { DownloadRequest, HistoryItem, VideoInfo } from "@/types/video.types"

const loadVideoPreview = () =>
  import("@/components/features/VideoPreview").then((m) => m.VideoPreview)
const loadDownloadPanel = () =>
  import("@/components/features/DownloadPanel").then((m) => m.DownloadPanel)
const loadFormatsTable = () =>
  import("@/components/features/FormatsTable").then((m) => m.FormatsTable)
const loadBatchQueue = () =>
  import("@/components/features/BatchQueue").then((m) => m.BatchQueue)
const loadRecentHistory = () =>
  import("@/components/features/RecentHistory").then((m) => m.RecentHistory)

const VideoPreview = dynamic(loadVideoPreview, {
  loading: () => <Skeleton className="h-[420px] w-full rounded-2xl" />,
})

const DownloadPanel = dynamic(loadDownloadPanel, {
  loading: () => <Skeleton className="h-[420px] w-full rounded-2xl" />,
})

const FormatsTable = dynamic(loadFormatsTable)
const BatchQueue = dynamic(loadBatchQueue, {
  loading: () => <Skeleton className="h-[340px] w-full rounded-2xl" />,
})
const RecentHistory = dynamic(loadRecentHistory)

export default function Home() {
  const [mode, setMode] = useState<WorkspaceMode>("single")
  const [videoUrl, setVideoUrl] = useState("")
  const [videoData, setVideoData] = useState<VideoInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [step, setStep] = useState<"hero" | "result">("hero")
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")

  const { items: historyItems, addHistoryItem, removeHistoryItem, clearHistory } =
    useDownloadHistory()

  const prefetchResultChunks = useCallback(() => {
    void loadVideoPreview()
    void loadDownloadPanel()
    void loadFormatsTable()
  }, [])

  const handleBack = useCallback(() => {
    setStep("hero")
    setVideoData(null)
    setVideoUrl("")
    setStatusMessage("Returned to URL input.")
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isHistoryOpen) {
          setIsHistoryOpen(false)
        } else if (step === "result") {
          handleBack()
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isHistoryOpen, step, handleBack])

  const fetchVideoInfo = async (url: string) => {
    const trimmedUrl = url.trim()
    prefetchResultChunks()
    setIsLoading(true)
    setStatusMessage("Fetching video metadata...")
    const loadingToast = toast.loading("Fetching video details...")

    try {
      const data = await VideoService.getVideoInfo(trimmedUrl)

      setVideoData(data)
      setVideoUrl(trimmedUrl)
      setMode("single")
      setStep("result")
      setIsHistoryOpen(false)
      setStatusMessage(`Loaded ${data.title}`)
      toast.dismiss(loadingToast)
      toast.success("Video ready")
    } catch (error) {
      toast.dismiss(loadingToast)
      const message =
        error instanceof Error
          ? error.message
          : "Failed to fetch video details. Please check the URL."
      setStatusMessage(message)
      toast.error(message)
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownload = (request: DownloadRequest) => {
    setIsDownloading(true)
    const label = request.format === "audio" ? "audio" : "video"
    setStatusMessage(`Starting ${label} download...`)
    toast.success(
      "Download started — your browser will save the file once ready.",
      { duration: 4500 },
    )

    try {
      const downloadUrl = VideoService.getDownloadUrl(request)
      VideoService.triggerBrowserDownload(downloadUrl)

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
    } catch (error) {
      toast.error("Failed to start download.")
      setStatusMessage("Failed to start download.")
      console.error(error)
    } finally {
      setTimeout(() => {
        setIsDownloading(false)
      }, 800)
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
    setVideoUrl(url)
    setVideoData(info)
    setMode("single")
    setStep("result")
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
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <AppHeader
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode)
          if (nextMode === "single" && !videoData) {
            setStep("hero")
          }
        }}
        historyCount={historyItems.length}
        isHistoryOpen={isHistoryOpen}
        onToggleHistory={() => setIsHistoryOpen((v) => !v)}
        onResetHome={() => {
          setMode("single")
          handleBack()
          setIsHistoryOpen(false)
        }}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 md:py-10"
      >
        <div role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </div>

        {isHistoryOpen && (
          <RecentHistory
            items={historyItems}
            onInspect={(url) => void fetchVideoInfo(url)}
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
        ) : (
          <AnimatePresence mode="wait">
            {step === "hero" || !videoData ? (
              <HeroSection
                key="hero"
                onVideoUrlSubmit={fetchVideoInfo}
                onPrefetch={prefetchResultChunks}
                isLoading={isLoading}
              />
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleBack}
                    className="group -ml-2 h-9 px-2 text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft
                      className="mr-1.5 h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                    New URL
                  </Button>
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    Press <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-sans text-[11px] font-medium text-foreground">Esc</kbd> to search another video
                  </span>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <VideoPreview video={videoData} videoUrl={videoUrl} />
                  </div>
                  <div className="lg:col-span-6">
                    <DownloadPanel
                      key={videoData.id || "panel"}
                      videoUrl={videoUrl}
                      videoData={videoData}
                      onDownload={handleDownload}
                      isDownloading={isDownloading}
                    />
                  </div>
                </div>

                <FormatsTable
                  videoUrl={videoUrl}
                  formats={videoData.formats}
                  onDownload={handleDownload}
                  isDownloading={isDownloading}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      <footer className="border-t border-border py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>ytdler — YouTube video, audio, clip &amp; caption downloader</p>
          <p>Only download media you have permission to save.</p>
        </div>
      </footer>
    </div>
  )
}
