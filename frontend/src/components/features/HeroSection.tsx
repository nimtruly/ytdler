"use client"

import { useEffect, useRef } from "react"
import { ArrowRight, ClipboardPaste, Link2 } from "lucide-react"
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
    .min(1, "Paste a YouTube link to inspect available formats")
    .refine((val) => VideoService.validateUrl(val), {
      message: "Enter a valid youtube.com, youtu.be, Shorts, or Music URL",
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
      toast.error("Clipboard blocked — press Ctrl+V in the URL field")
      inputRef.current?.focus()
    }
  }

  return (
    <section
      aria-labelledby="workspace-heading"
      className="mx-auto w-full max-w-3xl pt-6 pb-4 md:pt-12"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1
            id="workspace-heading"
            className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl"
          >
            Extract YouTube media
          </h1>
          <span className="font-mono text-xs text-muted-foreground">
            MP4 · MKV · MP3 · WAV · SRT
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5" noValidate>
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="youtube-url-input"
              className="text-xs font-medium text-muted-foreground"
            >
              YouTube URL
            </Label>
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              Ctrl K to focus
            </span>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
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
                className={`h-12 bg-card pr-24 text-base ${
                  errors.url ? "ring-2 ring-destructive" : ""
                }`}
                disabled={isLoading}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={handleClipboardButton}
                disabled={isLoading}
                className="absolute right-2 top-1/2 inline-flex min-h-[34px] -translate-y-1/2 items-center gap-1.5 rounded-md bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paste</span>
              </button>
            </div>

            <Button
              type="submit"
              className="h-12 shrink-0 px-6 text-sm font-semibold sm:w-auto"
              loading={isLoading}
            >
              {!isLoading && (
                <>
                  <span>Load</span>
                  <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>

          {errors.url && (
            <p
              id="youtube-url-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.url.message}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}
