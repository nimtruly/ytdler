"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ClipboardPaste,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Music,
  Scissors,
  ShieldCheck,
  Subtitles,
  Video,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { VideoService } from "@/services/video.service"

export type PreferredPreset = "video" | "audio" | "clip" | "captions" | "thumbnail"

interface HeroSectionProps {
  headlinePrefix?: string
  headlineHighlight?: string
  subtitle?: string
  showOutputsGrid?: boolean
  processingStage?: string | null
  onVideoUrlSubmit: (url: string, preset?: PreferredPreset) => void
  onPrefetch?: () => void
  isLoading: boolean
}

const HINTS = [
  "YouTube video link",
  "YouTube Shorts URL",
  "YouTube Music track",
  "youtu.be short link",
]

const FACTS = [
  { icon: Zap, text: "Public Videos & Shorts" },
  { icon: Video, text: "Direct MP4 & MP3" },
  { icon: ShieldCheck, text: "No Login Required" },
]

const LOADING_STAGES = [
  "Connecting to YouTube...",
  "Reading available streams...",
  "Preparing format list...",
]

const OUTPUTS: {
  id: PreferredPreset
  href: string
  icon: LucideIcon
  title: string
  detail: string
  tag: string
}[] = [
  {
    id: "video",
    href: "/youtube-video-downloader",
    icon: Film,
    title: "Video",
    detail: "Up to 8K, with sound",
    tag: "MP4",
  },
  {
    id: "audio",
    href: "/youtube-to-mp3",
    icon: Music,
    title: "Audio",
    detail: "Extract soundtrack",
    tag: "MP3",
  },
  {
    id: "clip",
    href: "/youtube-clip-trimmer",
    icon: Scissors,
    title: "Clip",
    detail: "Trim exact timestamps",
    tag: "CUT",
  },
  {
    id: "captions",
    href: "/youtube-subtitle-downloader",
    icon: Subtitles,
    title: "Captions",
    detail: "Download or embed subs",
    tag: "SRT",
  },
  {
    id: "thumbnail",
    href: "/youtube-thumbnail-downloader",
    icon: ImageIcon,
    title: "Thumbnail",
    detail: "Full HD video cover",
    tag: "JPG",
  },
]

function useRotatingHint(active: boolean) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!active) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % HINTS.length)
    }, 2600)
    return () => window.clearInterval(id)
  }, [active])
  return { index, text: HINTS[index] }
}

export function HeroSection({
  headlinePrefix = "YouTube Video",
  headlineHighlight = "Downloader",
  subtitle = "Save public YouTube videos, Shorts, audio, trimmed clips, and captions directly to your device. Free, fast, and no account login needed.",
  showOutputsGrid = true,
  processingStage,
  onVideoUrlSubmit,
  onPrefetch,
  isLoading,
}: HeroSectionProps) {
  const fieldRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const prefetchTimerRef = useRef<number | null>(null)
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [canPaste, setCanPaste] = useState(false)
  const [stageIdx, setStageIdx] = useState(0)

  const hint = useRotatingHint(!value)
  const isBusy = isLoading || Boolean(processingStage)

  useEffect(() => {
    if (!isLoading) {
      setStageIdx(0)
      return
    }
    const timer = window.setInterval(() => {
      setStageIdx((prev) => Math.min(prev + 1, LOADING_STAGES.length - 1))
    }, 1500)
    return () => window.clearInterval(timer)
  }, [isLoading])

  useEffect(() => {
    setCanPaste(Boolean(navigator.clipboard?.readText))
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const triggerNudge = () => {
    if (!fieldRef.current) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    fieldRef.current.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(5px)" },
        { transform: "translateX(-3px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 340, easing: "ease-out" },
    )
  }

  const submitUrl = (raw: string, presetOverride?: PreferredPreset) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      setError("Paste a YouTube link first.")
      triggerNudge()
      inputRef.current?.focus()
      return
    }
    if (!VideoService.validateUrl(trimmed)) {
      setError(
        "That is not a YouTube link. Paste a youtube.com, youtu.be, Shorts, or Music URL.",
      )
      triggerNudge()
      inputRef.current?.focus()
      return
    }
    setError(null)
    onVideoUrlSubmit(trimmed, presetOverride ?? "video")
  }

  useEffect(() => {
    return () => {
      if (prefetchTimerRef.current) {
        window.clearTimeout(prefetchTimerRef.current)
      }
    }
  }, [])

  const scheduleUrlPrefetch = (raw: string) => {
    if (prefetchTimerRef.current) {
      window.clearTimeout(prefetchTimerRef.current)
    }
    const trimmed = raw.trim()
    if (!trimmed || !VideoService.validateUrl(trimmed)) return
    prefetchTimerRef.current = window.setTimeout(() => {
      VideoService.prefetchVideoInfo(trimmed)
      onPrefetch?.()
    }, 250)
  }

  const handlePasteEvent = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim()
    if (pasted && VideoService.validateUrl(pasted)) {
      VideoService.prefetchVideoInfo(pasted)
      onPrefetch?.()
    }
  }

  const handlePasteButton = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim()
      if (!text) return
      setValue(text)
      setError(null)
      if (VideoService.validateUrl(text)) {
        VideoService.prefetchVideoInfo(text)
        onPrefetch?.()
        submitUrl(text)
      } else {
        inputRef.current?.focus()
      }
    } catch {
      inputRef.current?.focus()
    }
  }

  const activeStatusText =
    processingStage || (isLoading ? LOADING_STAGES[stageIdx] : null)

  return (
    <section className="w-full pt-4 pb-4 sm:pt-10 lg:pt-14">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <h1 className="font-display text-[clamp(2.15rem,9vw,3.3rem)] leading-[0.98] font-extrabold tracking-[-0.035em] break-words text-foreground sm:text-6xl lg:text-[4.35rem]">
          <span className="block font-medium text-muted-foreground">
            {headlinePrefix}
          </span>
          <span className="block">{headlineHighlight}</span>
        </h1>

        <p className="mt-5 max-w-[36rem] text-[16px] leading-relaxed text-muted-foreground sm:text-lg">
          {subtitle}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            submitUrl(value)
          }}
          className="mt-8 w-full max-w-2xl"
          noValidate
        >
          <label htmlFor="youtube-url-input" className="sr-only">
            YouTube link
          </label>
          <div
            className="search-progress-shell"
            data-active={isBusy ? "true" : "false"}
          >
            <div
              ref={fieldRef}
              className={`sheet-elevated relative flex w-full flex-wrap items-center gap-1.5 rounded-[22px] p-2 transition-shadow duration-200 focus-within:ring-2 sm:flex-nowrap ${
                error
                  ? "ring-2 ring-destructive/80 focus-within:ring-destructive"
                  : "focus-within:ring-foreground/20"
              }`}
            >
              <div className="relative min-w-0 flex-1">
                <input
                  id="youtube-url-input"
                  name="url"
                  ref={inputRef}
                  value={value}
                  onFocus={() => onPrefetch?.()}
                  onChange={(e) => {
                    const nextVal = e.target.value
                    setValue(nextVal)
                    if (error) setError(null)
                    scheduleUrlPrefetch(nextVal)
                  }}
                  onPaste={handlePasteEvent}
                  type="text"
                  inputMode="url"
                  maxLength={500}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  placeholder="YouTube video or Shorts link"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "youtube-url-error" : undefined}
                  disabled={isBusy}
                  className="h-12 w-full bg-transparent px-3 text-base font-normal text-foreground placeholder:text-transparent focus-visible:outline-none sm:text-[15px]"
                />
                {!value && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 right-1 flex items-center overflow-hidden text-base whitespace-nowrap text-muted-foreground sm:text-[15px]"
                  >
                    <span key={hint.index} className="word-in truncate">
                      {hint.text}
                    </span>
                  </span>
                )}
              </div>

              {value ? (
                <button
                  key="clear"
                  type="button"
                  onClick={() => {
                    setValue("")
                    setError(null)
                    inputRef.current?.focus()
                  }}
                  disabled={isBusy}
                  className="pop press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"
                  title="Clear input"
                  aria-label="Clear input"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : canPaste ? (
                <button
                  key="paste"
                  type="button"
                  onClick={handlePasteButton}
                  disabled={isBusy}
                  className="fade-in press group/paste inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"
                >
                  <ClipboardPaste
                    className="h-[17px] w-[17px] transition-transform duration-200 group-hover/paste:-rotate-6"
                    aria-hidden="true"
                  />
                  Paste
                </button>
              ) : null}

              <Button
                disabled={isBusy}
                type="submit"
                aria-busy={isBusy}
                className="group/key h-12 w-full shrink-0 gap-2 rounded-[14px] px-6 text-[15px] sm:w-auto"
              >
                {isBusy ? (
                  <span className="flex items-center gap-2">
                    <Loader2
                      className="h-[18px] w-[18px] animate-spin"
                      aria-hidden="true"
                    />
                    Processing…
                  </span>
                ) : (
                  <>
                    <Download
                      className="h-[18px] w-[18px] transition-transform duration-300 ease-out-expo group-hover/key:translate-y-0.5"
                      aria-hidden="true"
                    />
                    Download
                  </>
                )}
              </Button>
            </div>
          </div>

          {activeStatusText && (
            <div
              role="status"
              aria-live="polite"
              className="fade-in mt-3 space-y-1.5 px-2 text-left"
            >
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{activeStatusText}</span>
                <span className="font-mono text-[11px] tabular-nums">
                  Working
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-secondary">
                <div className="progress-sweep h-full w-1/3 rounded-full bg-foreground/80" />
              </div>
            </div>
          )}

          {error && (
            <p
              id="youtube-url-error"
              role="alert"
              className="fade-in mt-2.5 px-1 text-left text-sm font-medium text-destructive"
            >
              {error}
            </p>
          )}
        </form>

        <ul
          className="rise mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] font-medium text-muted-foreground"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          {FACTS.map(({ icon: Icon, text }, i) => (
            <li key={text} className="flex items-center gap-4">
              {i > 0 && (
                <span aria-hidden="true" className="h-3.5 w-px bg-border" />
              )}
              <span className="flex items-center gap-1.5">
                <Icon className="h-4 w-4 text-foreground" aria-hidden="true" />
                {text}
              </span>
            </li>
          ))}
        </ul>

        {showOutputsGrid && (
          <div
            className="rise mt-10 w-full max-w-4xl text-left"
            style={{ "--i": 3 } as React.CSSProperties}
          >
            <div className="sheet-elevated rounded-[28px] p-3 sm:p-4">
              <div className="flex items-center justify-between px-3 pt-2 pb-3">
                <h2 className="font-display text-lg font-bold text-foreground">
                  One link, every format
                </h2>
                <Link
                  href="/youtube-batch-downloader"
                  className="text-xs font-medium text-muted-foreground underline decoration-transparent underline-offset-4 transition-[color,text-decoration-color] hover:text-foreground hover:decoration-current"
                >
                  Batch queue
                </Link>
              </div>
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {OUTPUTS.map(({ id, href, icon: Icon, title, detail, tag }) => (
                  <li key={id}>
                    <Link
                      href={href}
                      className="group/row press flex items-center gap-3 rounded-[18px] px-3 py-2.5 transition-colors hover:bg-secondary/75"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-foreground transition-colors duration-200 group-hover/row:bg-primary group-hover/row:text-primary-foreground">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold text-foreground">
                          {title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {detail}
                        </span>
                      </span>
                      <span className="rounded-[6px] bg-secondary px-2 py-0.5 font-display text-[11px] font-bold tracking-wide text-muted-foreground tabular-nums transition-transform duration-300 ease-out-expo group-hover/row:-translate-x-1">
                        {tag}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-[transform,opacity] duration-300 ease-out-expo group-hover/row:translate-x-0 group-hover/row:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
