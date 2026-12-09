"use client"

import { useState } from "react"
import { Check, Copy, Send } from "lucide-react"
import { toast } from "react-hot-toast"
import { SiteShell } from "@/components/features/SiteShell"
import { Button } from "@/components/ui/button"

const SUPPORT_EMAIL = "support@ytdler.live"

export default function ContactPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      toast.success("Email address copied")
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error("Could not copy email")
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.")
      return
    }
    setSubmitted(true)
    toast.success("Message prepared. You can also email us directly.")
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="space-y-3 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Contact Us
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Report a broken stream, suggest a format, or ask a question about
            YTDLER.
          </p>
        </header>

        <div className="sheet-elevated space-y-6 rounded-[26px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary/70 p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Direct support email
              </p>
              <p className="font-mono text-sm font-semibold text-foreground">
                {SUPPORT_EMAIL}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="press inline-flex h-10 items-center gap-1.5 rounded-xl bg-card px-3.5 text-xs font-medium text-foreground hover:bg-background"
            >
              {copied ? (
                <Check className="pop h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          {submitted ? (
            <div className="space-y-3 rounded-2xl bg-secondary/50 p-6 text-center">
              <p className="font-display text-lg font-bold text-foreground">
                Thanks for reaching out, {name}.
              </p>
              <p className="text-sm text-muted-foreground">
                Your note has been recorded locally. For urgent inquiries, send
                an email directly to{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `YTDLER inquiry from ${name}`,
                  )}&body=${encodeURIComponent(message)}`}
                  className="font-medium text-foreground underline"
                >
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSubmitted(false)
                  setMessage("")
                }}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Your name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="h-12 w-full rounded-xl bg-secondary px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 w-full rounded-xl bg-secondary px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-message"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue..."
                  className="w-full resize-y rounded-xl bg-secondary px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  required
                />
              </div>

              <Button type="submit" size="lg" className="w-full">
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                Send message
              </Button>
            </form>
          )}
        </div>
      </div>
    </SiteShell>
  )
}
