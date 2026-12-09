"use client"

import { motion } from "framer-motion"
import { Link, ArrowRight } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { VideoService } from "@/services/video.service"

const schema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Please enter a YouTube URL")
    .refine((val) => VideoService.validateUrl(val), {
      message: "Please enter a valid YouTube URL (youtube.com or youtu.be)",
    }),
})

interface HeroSectionProps {
  onVideoUrlSubmit: (url: string) => void
  onPrefetch?: () => void
  isLoading: boolean
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: {
      duration: 0.18,
    },
  },
}

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
}

export function HeroSection({
  onVideoUrlSubmit,
  onPrefetch,
  isLoading,
}: HeroSectionProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ url: string }>({
    resolver: zodResolver(schema),
  })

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

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      exit="exit"
      className="flex min-h-[80vh] w-full flex-col items-center justify-center px-4"
    >
      <div className="glass relative flex w-full max-w-2xl flex-col items-center gap-8 rounded-3xl border p-8 px-6 text-center shadow-2xl md:p-12">
        {/* Background glow effect */}
        <div className="pointer-events-none absolute -z-10 h-64 w-64 rounded-full bg-emerald-400/20 blur-[80px]" />

        <motion.div variants={item}>
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
            Free • No Sign Up • Fast
          </span>
        </motion.div>

        <motion.div variants={item} className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 md:text-5xl lg:text-6xl">
            Download YouTube <br className="hidden md:block" />
            <span className="text-emerald-600">Videos Instantly</span>
          </h1>
          <p className="mx-auto max-w-lg text-lg text-muted-foreground">
            Paste your link below and choose your preferred quality. Download
            videos and audio in seconds.
          </p>
        </motion.div>

        <motion.form
          variants={item}
          onSubmit={handleSubmit(onSubmit)}
          className="flex w-full flex-col gap-4"
          noValidate
        >
          <div className="w-full text-left">
            <Input
              {...register("url")}
              type="url"
              onPaste={handlePaste}
              aria-label="YouTube video URL"
              aria-invalid={Boolean(errors.url)}
              placeholder="https://www.youtube.com/watch?v=..."
              icon={<Link className="h-5 w-5" />}
              className={
                errors.url ? "border-red-500 focus-visible:ring-red-500" : ""
              }
              disabled={isLoading}
              autoComplete="off"
            />
            {errors.url && (
              <p role="alert" className="mt-2 pl-2 text-sm text-red-500">
                {errors.url.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full text-lg shadow-emerald-200"
            loading={isLoading}
          >
            {!isLoading && "Get Video Info"}
            {!isLoading && <ArrowRight className="ml-2 h-5 w-5" />}
          </Button>
        </motion.form>
      </div>

      {/* Footer Text */}
      <motion.p
        variants={item}
        className="mt-8 text-sm text-muted-foreground opacity-60"
      >
        Supports YouTube, Shorts, and YouTube Music links
      </motion.p>
    </motion.div>
  )
}
