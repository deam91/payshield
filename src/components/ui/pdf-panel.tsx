"use client"

import { Dialog, DialogContent } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import {
    ArrowDownTrayIcon,
    ArrowPathIcon,
    ArrowsPointingOutIcon,
    DocumentTextIcon,
} from "@heroicons/react/24/outline"
import { useEffect, useState } from "react"

interface PdfPanelProps {
  /** Shown in the toolbar header */
  title?: string
  /** Supabase storage path (e.g. "userId/invoices/id.pdf"). null = not yet generated. */
  pdfUrl?: string | null
  /** POST endpoint to generate the PDF when pdfUrl is null */
  generateEndpoint?: string
  /** POST body for generation */
  generateBody?: Record<string, unknown>
  /** Called with the new Supabase storage path after successful generation */
  onGenerated?: (pdfUrl: string) => void
  /** Renders HTML directly via srcdoc (demand letter mode). Overrides pdfUrl. */
  htmlContent?: string
  /** Show the title/download/fullscreen toolbar. Default: true */
  showToolbar?: boolean
  className?: string
}

interface IframeOrPlaceholderProps {
  className?: string
  showGenerateButton: boolean
  isLoading: boolean
  iframeContent: { srcdoc: string } | { src: string } | null
  title: string | undefined
  generating: boolean
  onGenerate: () => void
}

function IframeOrPlaceholder({
  className: cls,
  showGenerateButton,
  isLoading,
  iframeContent,
  title,
  generating,
  onGenerate,
}: IframeOrPlaceholderProps) {
  if (showGenerateButton) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-4 bg-muted/30", cls)}>
        <DocumentTextIcon className="size-12 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">No PDF generated yet</p>
        <button
          onClick={onGenerate}
          disabled={generating}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {generating ? (
            <ArrowPathIcon className="size-4 animate-spin" />
          ) : (
            <DocumentTextIcon className="size-4" />
          )}
          {generating ? "Generating…" : "Generate PDF"}
        </button>
      </div>
    )
  }

  if (isLoading && !iframeContent) {
    return <div className={cn("animate-pulse bg-muted/50", cls)} />
  }

  if (iframeContent) {
    return (
      <iframe
        {...iframeContent}
        className={cn("w-full h-full border-0", cls)}
        style={{ colorScheme: "light" }}
        title={title ?? "Document preview"}
      />
    )
  }

  return (
    <div className={cn("flex items-center justify-center bg-muted/30", cls)}>
      <p className="text-sm text-muted-foreground">Unable to load document</p>
    </div>
  )
}

export function PdfPanel({
  title,
  pdfUrl,
  generateEndpoint,
  generateBody,
  onGenerated,
  htmlContent,
  showToolbar = true,
  className,
}: PdfPanelProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [urlLoading, setUrlLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  // Fetch a signed URL whenever the stored pdfUrl changes
  useEffect(() => {
    if (!pdfUrl || htmlContent) return
    const controller = new AbortController()
    setSignedUrl(null)
    setUrlLoading(true)
    fetch(`/api/pdf/signed-url?path=${encodeURIComponent(pdfUrl)}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        setSignedUrl(d.url ?? null)
        setUrlLoading(false)
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setSignedUrl(null)
          setUrlLoading(false)
        }
      })
    return () => controller.abort()
  }, [pdfUrl, htmlContent])

  async function handleGenerate() {
    if (!generateEndpoint) return
    setGenerating(true)
    try {
      const res = await fetch(generateEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(generateBody ?? {}),
      })
      if (!res.ok) return
      const data = await res.json()
      const url: string | undefined = data.pdf_url
      if (url) onGenerated?.(url)
    } finally {
      setGenerating(false)
    }
  }

  function handleDownload() {
    const src = signedUrl
    if (!src) return
    window.open(src, "_blank")
  }

  const iframeContent = htmlContent
    ? { srcdoc: htmlContent }
    : signedUrl
    ? { src: `${signedUrl}#toolbar=0&navpanes=0` }
    : null

  const showGenerateButton = !htmlContent && !pdfUrl && !!generateEndpoint

  const isLoading = urlLoading || generating

  return (
    <div className={cn("flex flex-col h-full bg-background rounded-tl-lg overflow-hidden", className)}>
      {showToolbar && (
        <div className="flex items-center gap-2 border-b border-border px-3 py-2 shrink-0">
          <DocumentTextIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate text-sm font-medium text-foreground">
            {title ?? "Document"}
          </span>
          {!htmlContent && (
            <button
              onClick={handleDownload}
              disabled={!signedUrl}
              aria-label="Download PDF"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 transition-colors"
            >
              <ArrowDownTrayIcon className="size-4" />
            </button>
          )}
          <button
            onClick={() => setFullscreen(true)}
            aria-label="Open fullscreen"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <ArrowsPointingOutIcon className="size-4" />
          </button>
        </div>
      )}

      {/* Viewer area - grey canvas, A4-proportioned white page with shadow */}
      <div className="flex-1 overflow-auto bg-[#e8e8e8] dark:bg-neutral-600 p-6">
        <div className="w-full aspect-[210/297] shadow-[0_2px_16px_rgba(0,0,0,0.18)]">
          <IframeOrPlaceholder
            className="w-full h-full"
            showGenerateButton={showGenerateButton}
            isLoading={isLoading}
            iframeContent={iframeContent}
            title={title}
            generating={generating}
            onGenerate={handleGenerate}
          />
        </div>
      </div>

      {/* Fullscreen dialog */}
      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent className="max-w-none sm:max-w-none w-[90vw] h-[90vh] p-0 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2 shrink-0">
            <DocumentTextIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="flex-1 truncate text-sm font-medium">{title ?? "Document"}</span>
            {!htmlContent && (
              <button
                onClick={handleDownload}
                disabled={!signedUrl}
                aria-label="Download PDF"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 transition-colors"
              >
                <ArrowDownTrayIcon className="size-4" />
              </button>
            )}
          </div>
          <div className="flex-1 overflow-auto bg-[#e8e8e8] dark:bg-neutral-600 p-6">
            <div className="w-full aspect-[210/297] shadow-[0_2px_16px_rgba(0,0,0,0.18)]">
              <IframeOrPlaceholder
                className="w-full h-full"
                showGenerateButton={showGenerateButton}
                isLoading={isLoading}
                iframeContent={iframeContent}
                title={title}
                generating={generating}
                onGenerate={handleGenerate}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
