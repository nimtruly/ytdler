"use client"

import { useEffect } from "react"
import Link from "next/link"
import { RotateCcw } from "lucide-react"

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error)
  }, [error])

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-16 text-center text-foreground">
      <div className="sheet-elevated w-full max-w-md space-y-5 rounded-[26px] p-8">
        <p className="font-mono text-sm font-semibold text-muted-foreground">
          500
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Something went wrong
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          An unexpected error interrupted this page. Try reloading the view or
          return to the homepage.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={reset}
            className="press inline-flex h-11 items-center gap-2 rounded-[14px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/"
            className="press inline-flex h-11 items-center rounded-[14px] bg-secondary px-4 text-sm font-medium text-foreground hover:bg-secondary/80"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  )
}
