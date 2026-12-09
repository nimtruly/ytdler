"use client"

import { useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { ArrowRight, ClipboardPaste, Link2, Scissors, Subtitles, Video, Music } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { toast } from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { VideoService } from "@/services/video.service"

const schema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Enter a YouTube link to inspect available formats")
    .refine((val) => VideoService.validateUrl(val), {
      message: "Enter a valid youtube.com, youtu.be, Shorts, or Music link",
    }),
})

interface HeroSectionProps {
  onVideoUrlSubmit: (url: string) => void
  onPrefetch?: () => void
  isLoading: boolean
}

export function HeroSection({
  onVideoUrlSubmit,
  onPrefetch,
  isLoading,
}: HeroSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<{ url: string }>({
    resolver: zodResolver(schema),
  })

  const { ref: registerRef, ...urlField } = register("url")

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

  const onSubmit = (data: { url: string }) => {
    onVideoUrlSubmit(data.url)
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim()
    if (pasted && VideoService.validateUrl(pasted)) {
      VideoService.prefetchVideoInfo(pasted)
      onPrefetch?.()
    }
  }

  const handleClipboardButton = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim()
      if (!text) {
        toast.error("Clipboard is empty")
        return
      }
      setValue("url", text, { shouldValidate: true })
      if (VideoService.validateUrl(text)) {
        VideoService.prefetchVideoInfo(text)
        onPrefetch?.()
      }
      inputRef.current?.focus()
    } catch {
      toast.error("Clipboard access blocked — press Ctrl+V in the input instead")
      inputRef.current?.focus()
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      aria-labelledby="workspace-heading"
      className="mx-auto flex w-full max-w-3xl flex-col items-center py-10 md:py-16"
    >
      <div className="w-full space-y-8">
        <div className="space-y-3 text-left sm:text-center">
          <h1
            id="workspace-heading"
            className="text-balance text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl md:text-5xl"
          >
            Download YouTube video, audio, clips, and captions.
          </h1>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Paste any YouTube, Shorts, or Music link to inspect streams, trim exact
            timestamps, pick containers, or extract subtitles.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="surface-elevated rounded-2xl p-5 sm:p-6"
          noValidate
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="youtube-url-input"
                className="text-sm font-semibold text-foreground"
              >
                YouTube URL
              </Label>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Press <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-sans text-[11px] font-medium text-foreground">Ctrl K</kbd> to focus
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Input
                  {...urlField}
                  ref={(el) => {
                    registerRef(el)
                    inputRef.current = el
                  }}
                  id="youtube-url-input"
                  type="url"
                  onPaste={handlePaste}
                  aria-invalid={Boolean(errors.url)}
                  aria-describedby={errors.url ? "youtube-url-error" : undefined}
                  placeholder="https://www.youtube.com/watch?v=..."
                  icon={<Link2 className="h-4 w-4" aria-hidden="true" />}
                  className={`h-12 pr-24 text-base ${
                    errors.url
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }`}
                  disabled={isLoading}
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={handleClipboardButton}
                  disabled={isLoading}
                  className="absolute right-2 top-1/2 inline-flex min-h-[34px] -translate-y-1/2 items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Paste</span>
                </button>
              </div>

              <Button
                type="submit"
                className="h-12 shrink-0 px-6 text-base font-semibold sm:w-auto"
                loading={isLoading}
              >
                {!isLoading && (
                  <>
                    <span>Inspect</span>
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>

            {errors.url && (
              <p
                id="youtube-url-error"
                role="alert"
                className="text-sm font-medium text-destructive"
              >
                {errors.url.message}
              </p>
            )}
          </div>
        </form>

        <ul
          aria-label="Supported capabilities"
          className="grid grid-cols-2 gap-3 text-sm text-muted-foreground sm:grid-cols-4"
        >
          <li className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5">
            <Video className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">Up to 8K MP4/MKV</span>
          </li>
          <li className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5">
            <Music className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">MP3 / M4A / WAV</span>
          </li>
          <li className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5">
            <Scissors className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">Clip Trimming</span>
          </li>
          <li className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5">
            <Subtitles className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">SRT / VTT Subs</span>
          </li>
        </ul>
      </div>
    </motion.section>
  )
}
