"use client"

import { useEffect, useState } from "react"
import { Clock, X } from "lucide-react"

interface RateLimitNoticeProps {
  retryAfterSeconds: number
  message?: string
  onDismiss: () => void
}

export function RateLimitNotice({
  retryAfterSeconds,
  message,
  onDismiss,
}: RateLimitNoticeProps) {
  const [secondsLeft, setSecondsLeft] = useState(
    Math.max(1, Math.ceil(retryAfterSeconds)),
  )

  useEffect(() => {
    setSecondsLeft(Math.max(1, Math.ceil(retryAfterSeconds)))
  }, [retryAfterSeconds])

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [secondsLeft])

  return (
    <div
      role="status"
      aria-live="polite"
      className="sheet-elevated mx-auto mb-6 flex w-full max-w-3xl items-start justify-between gap-3 rounded-[20px] p-4"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
          <Clock className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="space-y-0.5 text-sm">
          <p className="font-semibold text-foreground">
            {message || "Rate limit reached for your IP address."}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {secondsLeft > 0
              ? `You can try again in ${secondsLeft}s.`
              : "You can try your request again now."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss rate limit notice"
        className="press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}
