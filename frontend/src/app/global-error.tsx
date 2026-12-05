"use client"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-dvh flex-col items-center justify-center bg-[#111110] px-4 text-center font-sans text-[#f2f1ec]">
        <div className="w-full max-w-md space-y-5 rounded-[26px] bg-[#181816] p-8 shadow-2xl">
          <p className="font-mono text-sm font-semibold text-[#a6a49d]">
            500
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            Application error
          </h1>
          <p className="text-sm leading-relaxed text-[#a6a49d]">
            A critical error occurred while rendering YTDLER. Reload the page to
            continue.
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center rounded-[14px] bg-[#f2f1ec] px-5 text-sm font-semibold text-[#111110] hover:opacity-90"
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  )
}
