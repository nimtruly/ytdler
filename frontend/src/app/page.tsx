"use client"

import { useCallback, useState } from "react"
import dynamic from "next/dynamic"
import { motion, AnimatePresence } from "framer-motion"
import { HeroSection } from "@/components/features/HeroSection"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft } from "lucide-react"
import { toast } from "react-hot-toast"
import { VideoService } from "@/services/video.service"
import type { VideoInfo } from "@/types/video.types"

const loadVideoPreview = () =>
  import("@/components/features/VideoPreview").then((m) => m.VideoPreview)
const loadDownloadPanel = () =>
  import("@/components/features/DownloadPanel").then((m) => m.DownloadPanel)

const VideoPreview = dynamic(loadVideoPreview, {
  loading: () => <Skeleton className="h-[420px] w-full rounded-3xl" />,
})

const DownloadPanel = dynamic(loadDownloadPanel, {
  loading: () => <Skeleton className="h-[420px] w-full rounded-3xl" />,
})

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("")
  const [videoData, setVideoData] = useState<VideoInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [step, setStep] = useState<"hero" | "result">("hero")

  const prefetchResultChunks = useCallback(() => {
    void loadVideoPreview()
    void loadDownloadPanel()
  }, [])

  const fetchVideoInfo = async (url: string) => {
    const trimmedUrl = url.trim()
    prefetchResultChunks()
    setIsLoading(true)
    const loadingToast = toast.loading("Fetching video details...")

    try {
      const data = await VideoService.getVideoInfo(trimmedUrl)

      setVideoData(data)
      setVideoUrl(trimmedUrl)
      setStep("result")
      toast.dismiss(loadingToast)
      toast.success("Video found!")
    } catch (error) {
      toast.dismiss(loadingToast)
      const message =
        error instanceof Error
          ? error.message
          : "Failed to fetch video details. Please check the URL."
      toast.error(message)
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownload = async (
    format: string,
    quality: string,
    suffix?: string,
  ) => {
    setIsDownloading(true)
    toast.success(
      "Download started! Your browser will save the file once ready.",
      { duration: 5000 },
    )

    try {
      const downloadUrl = VideoService.getDownloadUrl({
        url: videoUrl,
        format,
        quality,
        suffix,
      })

      const iframe = document.createElement("iframe")
      iframe.style.display = "none"
      iframe.src = downloadUrl
      document.body.appendChild(iframe)

      setTimeout(() => {
        iframe.remove()
      }, 5 * 60 * 1000)
    } catch (error) {
      toast.error("Failed to trigger download.")
      console.error(error)
    } finally {
      setTimeout(() => {
        setIsDownloading(false)
      }, 800)
    }
  }

  const handleBack = () => {
    setStep("hero")
    setVideoData(null)
    setVideoUrl("")
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 font-sans text-gray-900 selection:bg-emerald-100 selection:text-emerald-900">
      {/* Decorative Blob */}
      <div className="pointer-events-none absolute top-0 right-0 -z-10 h-[420px] w-[420px] rounded-full bg-gradient-to-b from-emerald-100/40 to-transparent blur-2xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 -z-10 h-[420px] w-[420px] rounded-full bg-gradient-to-t from-gray-100/40 to-transparent blur-2xl" />

      <div className="container mx-auto px-4 py-8 md:py-16">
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
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="mx-auto max-w-6xl"
            >
              <div className="mb-8">
                <Button
                  variant="ghost"
                  onClick={handleBack}
                  className="group pl-0 hover:bg-transparent hover:text-emerald-600"
                >
                  <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                  Back to Search
                </Button>
              </div>

              <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
                <VideoPreview video={videoData} />
                <DownloadPanel
                  key={videoData.id || "panel"}
                  videoData={videoData}
                  onDownload={handleDownload}
                  isDownloading={isDownloading}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
