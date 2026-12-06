"use client"

import { useRouter } from "next/navigation"
import { toast } from "react-hot-toast"
import { SiteShell } from "@/components/features/SiteShell"
import { RecentHistory } from "@/components/features/RecentHistory"
import { useDownloadHistory } from "@/hooks/useDownloadHistory"
import { VideoService } from "@/services/video.service"
import type { HistoryItem } from "@/types/video.types"

export default function HistoryPage() {
  const router = useRouter()
  const { items, removeHistoryItem, clearHistory } = useDownloadHistory()

  const handleInspect = (url: string) => {
    const id = VideoService.extractVideoId(url)
    if (id) {
      router.push(`/?v=${encodeURIComponent(id)}`)
    } else {
      router.push("/")
    }
  }

  const handleRedownload = (item: HistoryItem) => {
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

  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-2 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Download History
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Saved locally in your browser. Nothing is uploaded or stored on our
            servers.
          </p>
        </header>

        <RecentHistory
          items={items}
          onInspect={handleInspect}
          onRedownload={handleRedownload}
          onRemove={removeHistoryItem}
          onClear={clearHistory}
        />
      </div>
    </SiteShell>
  );
}
