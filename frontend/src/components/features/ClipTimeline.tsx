"use client"

interface ClipTimelineProps {
  duration: number
  startSec: number
  endSec: number
  trimEnabled: boolean
  onChangeRange: (start: number, end: number) => void
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "00:00"
  const s = Math.floor(seconds)
  const hrs = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  const pad = (n: number) => n.toString().padStart(2, "0")
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`
}

export function ClipTimeline({
  duration,
  startSec,
  endSec,
  trimEnabled,
  onChangeRange,
}: ClipTimelineProps) {
  const safeDuration = Math.max(1, Math.floor(duration || 0))
  const clampedStart = Math.max(0, Math.min(startSec, safeDuration - 1))
  const clampedEnd = Math.max(clampedStart + 1, Math.min(endSec, safeDuration))

  const leftPct = (clampedStart / safeDuration) * 100
  const widthPct = ((clampedEnd - clampedStart) / safeDuration) * 100
  const selectedLen = trimEnabled ? clampedEnd - clampedStart : safeDuration

  return (
    <div className="space-y-2 pt-3">
      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-muted-foreground">
        <span>
          {trimEnabled
            ? `${formatTimecode(clampedStart)} → ${formatTimecode(clampedEnd)}`
            : `00:00 → ${formatTimecode(safeDuration)}`}
        </span>
        <span className={trimEnabled ? "font-semibold text-foreground" : ""}>
          {trimEnabled
            ? `Clip ${formatTimecode(selectedLen)}`
            : `Full ${formatTimecode(safeDuration)}`}
        </span>
      </div>

      <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className={`absolute top-0 bottom-0 rounded-full transition-colors ${
            trimEnabled ? "bg-primary" : "bg-foreground/25"
          }`}
          style={{
            left: `${trimEnabled ? leftPct : 0}%`,
            width: `${trimEnabled ? widthPct : 100}%`,
          }}
        />
      </div>

      {trimEnabled && (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {safeDuration > 30 && (
              <button
                type="button"
                onClick={() => onChangeRange(0, 30)}
                className="rounded-md bg-card px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                First 30s
              </button>
            )}
            {safeDuration > 60 && (
              <button
                type="button"
                onClick={() => onChangeRange(0, 60)}
                className="rounded-md bg-card px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                First 1m
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeRange(0, safeDuration)}
              className="rounded-md bg-card px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Reset full
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-muted-foreground">
                In ({formatTimecode(clampedStart)})
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(0, safeDuration - 1)}
                value={clampedStart}
                onChange={(e) => {
                  const nextStart = Number(e.target.value)
                  const nextEnd = Math.max(nextStart + 1, clampedEnd)
                  onChangeRange(nextStart, Math.min(nextEnd, safeDuration))
                }}
                aria-label="Clip start time"
                className="h-1.5 w-full cursor-pointer accent-primary"
              />
            </label>

            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-muted-foreground">
                Out ({formatTimecode(clampedEnd)})
              </span>
              <input
                type="range"
                min={1}
                max={safeDuration}
                value={clampedEnd}
                onChange={(e) => {
                  const nextEnd = Number(e.target.value)
                  const nextStart = Math.min(clampedStart, nextEnd - 1)
                  onChangeRange(Math.max(0, nextStart), nextEnd)
                }}
                aria-label="Clip end time"
                className="h-1.5 w-full cursor-pointer accent-primary"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
