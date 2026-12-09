"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { toast } from "react-hot-toast"
import { SiteShell } from "@/components/features/SiteShell"
import {
  HeroSection,
  type PreferredPreset,
} from "@/components/features/HeroSection"
import { RateLimitNotice } from "@/components/features/RateLimitNotice"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDownloadHistory } from "@/hooks/useDownloadHistory"
import { RateLimitError, VideoService } from "@/services/video.service"
import { YOUTUBE_TOOLS, getToolBySlug } from "@/config/tools"
import type {
  DownloadJobProgress,
  DownloadRequest,
  VideoInfo,
} from "@/types/video.types"

const VideoPreview = dynamic(
  () =>
    import("@/components/features/VideoPreview").then((m) => m.VideoPreview),
  { loading: () => <Skeleton className="h-[380px] w-full rounded-[26px]" /> },
)

const DownloadPanel = dynamic(
  () =>
    import("@/components/features/DownloadPanel").then((m) => m.DownloadPanel),
  { loading: () => <Skeleton className="h-[380px] w-full rounded-[26px]" /> },
)

const FormatsTable = dynamic(() =>
  import("@/components/features/FormatsTable").then((m) => m.FormatsTable),
)

const BatchQueue = dynamic(
  () => import("@/components/features/BatchQueue").then((m) => m.BatchQueue),
  { loading: () => <Skeleton className="h-[320px] w-full rounded-[26px]" /> },
)

interface ToolPageWorkspaceProps {
  slug: string
}

export function ToolPageWorkspace({ slug }: ToolPageWorkspaceProps) {
  const tool = getToolBySlug(slug) || YOUTUBE_TOOLS[0]
  const { addHistoryItem } = useDownloadHistory()

  const [videoUrl, setVideoUrl] = useState("")
  const [videoData, setVideoData] = useState<VideoInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [trimEnabled, setTrimEnabled] = useState(tool.preset === "clip")
  const [clipStartSec, setClipStartSec] = useState(0)
  const [clipEndSec, setClipEndSec] = useState(0)
  const [rateLimit, setRateLimit] = useState<{
    message: string
    retryAfter: number
  } | null>(null)
  const [jobProgress, setJobProgress] = useState<DownloadJobProgress | null>(null)
  const sseCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      sseCleanupRef.current?.()
    }
  }, [])

  const handleInspect = useCallback(
    async (url: string, preset?: PreferredPreset) => {
      const trimmed = url.trim()
      setIsLoading(true)
      setRateLimit(null)
      const loadingToast = toast.loading("Fetching video details...")

      try {
        const data = await VideoService.getVideoInfo(trimmed)
        setVideoData(data)
        setVideoUrl(trimmed)
        setTrimEnabled((preset ?? tool.preset) === "clip")
        setClipStartSec(0)
        setClipEndSec(Math.max(1, Math.floor(data.duration || 0)))
        toast.dismiss(loadingToast)

        if ((preset ?? tool.preset) === "thumbnail") {
          VideoService.triggerBrowserDownload(
            VideoService.getThumbnailDownloadUrl(trimmed),
          )
          toast.success("Downloading HD thumbnail...")
        } else {
          toast.success("Video ready")
        }
      } catch (error) {
        toast.dismiss(loadingToast)
        if (error instanceof RateLimitError) {
          setRateLimit({
            message: error.message,
            retryAfter: error.retryAfterSeconds,
          })
          toast.error(error.message)
        } else {
          const msg =
            error instanceof Error
              ? error.message
              : "Failed to fetch video details."
          toast.error(msg)
        }
      } finally {
        setIsLoading(false)
      }
    },
    [tool.preset],
  )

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
        toast.error(
          error instanceof Error ? error.message : "Failed to start download.",
        )
      }
    }
  }

  return (
    <SiteShell>
      <div className="space-y-14">
        {rateLimit && (
          <RateLimitNotice
            message={rateLimit.message}
            retryAfterSeconds={rateLimit.retryAfter}
            onDismiss={() => setRateLimit(null)}
          />
        )}

        {tool.preset === "batch" && !videoData ? (
          <BatchQueue
            onSelectVideo={(url, info) => {
              setVideoUrl(url)
              setVideoData(info)
              setClipStartSec(0)
              setClipEndSec(Math.max(1, Math.floor(info.duration || 0)))
            }}
            onRecordHistory={(url, info, format, quality) =>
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
          />
        ) : !videoData ? (
          <HeroSection
            headlinePrefix={tool.headlinePrefix}
            headlineHighlight={tool.headlineHighlight}
            subtitle={tool.description}
            showOutputsGrid={false}
            onVideoUrlSubmit={(url, preset) => void handleInspect(url, preset)}
            isLoading={isLoading}
          />
        ) : (
          <div className="result-in space-y-6">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                sseCleanupRef.current?.()
                sseCleanupRef.current = null
                setJobProgress(null)
                setIsDownloading(false)
                setVideoData(null)
                setVideoUrl("")
              }}
              className="group -ml-2 h-9 px-2.5 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft
                className="mr-1.5 h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              New link
            </Button>

            <div className="grid gap-6 lg:grid-cols-12">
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
                  key={`${videoData.id}-${tool.preset}`}
                  videoUrl={videoUrl}
                  videoData={videoData}
                  initialFormat={tool.preset === "audio" ? "audio" : "video"}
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

        {/* How it works */}
        <section className="mx-auto max-w-4xl space-y-5">
          <h2 className="text-center font-display text-2xl font-bold tracking-tight text-foreground">
            How to use {tool.name}
          </h2>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {tool.steps.map((step, idx) => (
              <li
                key={step.title}
                className="sheet-elevated rounded-[22px] p-5 space-y-2"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-secondary font-mono text-xs font-bold text-foreground">
                  {idx + 1}
                </span>
                <h3 className="font-display text-base font-bold text-foreground">
                  {step.title}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {step.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQs */}
        <section className="mx-auto max-w-3xl space-y-4">
          <h2 className="text-center font-display text-2xl font-bold tracking-tight text-foreground">
            Frequently asked questions
          </h2>
          <div className="space-y-2.5">
            {tool.faqs.map((faq) => (
              <details
                key={faq.q}
                className="accordion sheet-elevated rounded-[20px] px-5 py-4"
              >
                <summary className="cursor-pointer list-none font-display text-sm font-bold text-foreground">
                  {faq.q}
                </summary>
                <p className="pt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Other tools */}
        <section className="mx-auto max-w-4xl space-y-4">
          <h2 className="text-center font-display text-lg font-bold text-foreground">
            More YouTube tools
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {YOUTUBE_TOOLS.filter((t) => t.slug !== tool.slug).map((other) => (
              <Link
                key={other.slug}
                href={`/${other.slug}`}
                className="press inline-flex h-10 items-center gap-2 rounded-xl bg-card px-4 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                <span>{other.name}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {other.tag}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </SiteShell>
  )
}
