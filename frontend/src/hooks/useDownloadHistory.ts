"use client"

import { useCallback, useEffect, useState } from "react"
import type { HistoryItem } from "@/types/video.types"

const STORAGE_KEY = "ytdler-download-history-v1"
const MAX_HISTORY_ITEMS = 25

export function useDownloadHistory() {
  const [items, setItems] = useState<HistoryItem[]>([])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        setItems(parsed.slice(0, MAX_HISTORY_ITEMS))
      }
    } catch {
      // Ignore malformed storage
    }
  }, [])

  const persist = useCallback((next: HistoryItem[]) => {
    setItems(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage quota exceeded or unavailable
    }
  }, [])

  const addHistoryItem = useCallback(
    (entry: Omit<HistoryItem, "id" | "timestamp">) => {
      setItems((prev) => {
        const nextItem: HistoryItem = {
          ...entry,
          id: `${entry.videoId}-${Date.now()}`,
          timestamp: Date.now(),
        }
        const filtered = prev.filter(
          (i) =>
            !(
              i.videoId === entry.videoId &&
              i.format === entry.format &&
              i.quality === entry.quality
            ),
        )
        const updated = [nextItem, ...filtered].slice(0, MAX_HISTORY_ITEMS)
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
        } catch {
          // Ignore
        }
        return updated
      })
    },
    [],
  )

  const removeHistoryItem = useCallback(
    (id: string) => {
      persist(items.filter((i) => i.id !== id))
    },
    [items, persist],
  )

  const clearHistory = useCallback(() => {
    persist([])
  }, [persist])

  return {
    items,
    addHistoryItem,
    removeHistoryItem,
    clearHistory,
  }
}
