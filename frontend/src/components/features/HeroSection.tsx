"use client"

import React, { useEffect, useRef, useState } from "react"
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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { VideoService } from "@/services/video.service"

export type PreferredPreset = "video" | "audio" | "clip" | "captions" | "thumbnail"

interface HeroSectionProps {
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

const OUTPUTS: {
  id: PreferredPreset
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  title: string
  detail: string
  tag: string
}[] = [
  {
    id: "video",
    icon: Film,
    title: "Video",
    detail: "Up to 8K, with sound",
    tag: "MP4",
  },
  {
    id: "audio",
    icon: Music,
    title: "Audio",
    detail: "Extract soundtrack",
    tag: "MP3",
  },
  {
    id: "clip",
    icon: Scissors,
    title: "Clip",
    detail: "Trim exact timestamps",
    tag: "CUT",
  },
  {
    id: "captions",
    icon: Subtitles,
    title: "Captions",
    detail: "Download or embed subs",
    tag: "SRT",
  },
  {
    id: "thumbnail",
    icon: ImageIcon,
    title: "Thumbnail",
    detail: "Full HD video cover",
    tag: "JPG",
  },
]

const FACTS = [
  { icon: Zap, text: "Public Videos & Shorts" },
  { icon: Video, text: "Direct MP4 & MP3" },
  { icon: ShieldCheck, text: "No Login Required" },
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
  onVideoUrlSubmit,
  onPrefetch,
  isLoading,
}: HeroSectionProps) {
  const fieldRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [canPaste, setCanPaste] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<PreferredPreset>("video")

  const hint = useRotatingHint(!value)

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
    onVideoUrlSubmit(trimmed, presetOverride ?? selectedPreset)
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

  const handleSelectOutput = (preset: PreferredPreset) => {
    setSelectedPreset(preset)
    if (value.trim() && VideoService.validateUrl(value.trim())) {
      submitUrl(value, preset)
    } else {
      inputRef.current?.focus()
    }
  }

  return (
    <section className="w-full pt-6 pb-4 sm:pt-12 lg:pt-16">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14">
        <div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-left">
          <h1 className="font-display text-[clamp(2.2rem,9vw,3.2rem)] leading-[0.98] font-extrabold tracking-[-0.035em] break-words text-foreground sm:text-6xl lg:text-[4.5rem]">
            <span className="block font-medium text-muted-foreground">
              YouTube Video
            </span>
            <span className="block">Downloader</span>
          </h1>

          <p className="mt-5 max-w-[34rem] text-[16px] leading-relaxed text-muted-foreground sm:text-lg">
            Save public YouTube videos, Shorts, audio, trimmed clips, and
            captions directly to your device. Free, fast, and no account login
            needed.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              submitUrl(value)
            }}
            className="mt-8 w-full max-w-xl"
            noValidate
          >
            <label htmlFor="youtube-url-input" className="sr-only">
              YouTube link
            </label>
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
                  onChange={(e) => {
                    setValue(e.target.value)
                    if (error) setError(null)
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
                  disabled={isLoading}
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
                  className="pop press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground"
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
                  className="fade-in press group/paste inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <ClipboardPaste
                    className="h-[17px] w-[17px] transition-transform duration-200 group-hover/paste:-rotate-6"
                    aria-hidden="true"
                  />
                  Paste
                </button>
              ) : null}

              <Button
                disabled={isLoading}
                type="submit"
                aria-busy={isLoading}
                className="group/key h-12 w-full shrink-0 gap-2 rounded-[14px] px-6 text-[15px] sm:w-auto"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                    Fetching…
                  </span>
                ) : (
                  <>
                    <Download
                      className="h-[18px] w-[18px] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/key:translate-y-0.5"
                      aria-hidden="true"
                    />
                    Download
                  </>
                )}
              </Button>
            </div>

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
            className="rise mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] font-medium text-muted-foreground lg:justify-start"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            {FACTS.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex items-center gap-4">
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-px bg-border"
                  />
                )}
                <span className="flex items-center gap-1.5">
                  <Icon className="h-4 w-4 text-foreground" aria-hidden="true" />
                  {text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right column: IGDLER-style "One link, every format" panel */}
        <div
          className="rise min-w-0 w-full"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          <div className="sheet-elevated rounded-[28px] p-2">
            <h2 className="px-4 pt-4 pb-2 font-display text-lg font-bold text-foreground">
              One link, every format
            </h2>
            <ul className="space-y-1">
              {OUTPUTS.map(({ id, icon: Icon, title, detail, tag }, i) => {
                const active = selectedPreset === id
                return (
                  <li
                    key={id}
                    className="rise"
                    style={{ "--i": 4 + i } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectOutput(id)}
                      className={`group/row press flex w-full items-center gap-3.5 rounded-[20px] px-3 py-2.5 text-left transition-colors ${
                        active
                          ? "bg-secondary/90"
                          : "hover:bg-secondary/65"
                      }`}
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] transition-colors duration-200 ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground group-hover/row:bg-primary group-hover/row:text-primary-foreground"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-foreground">
                          {title}
                        </span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {detail}
                        </span>
                      </span>
                      <span className="rounded-[6px] bg-secondary px-2 py-1 font-display text-xs font-bold tracking-wide text-muted-foreground tabular-nums transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/row:-translate-x-1">
                        {tag}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 -translate-x-1 text-muted-foreground opacity-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/row:translate-x-0 group-hover/row:opacity-100"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
