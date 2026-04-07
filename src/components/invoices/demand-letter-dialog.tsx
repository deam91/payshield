"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DocumentEditor } from "@/components/ui/document-editor";
import { DEMAND_LETTER_TEMPLATES } from "@/lib/demand-letters/templates";
import { WindowChrome } from "@/components/shared/terminal";
import { CheckIcon } from "@heroicons/react/24/outline";

interface DemandLetterDialogProps {
  invoiceId: string;
}

type Step = "pick" | "edit";

export function DemandLetterDialog({ invoiceId }: DemandLetterDialogProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [loading, setLoading] = useState(false);
  const [contentHtml, setContentHtml] = useState("");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  async function handlePickTemplate(key: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, templateKey: key, action: "generate" }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.content_html) {
        setContentHtml(data.content_html);
        setStep("edit");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSendEmail() {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, contentHtml, action: "send_email" }),
      });
      if (!res.ok) return;
      setSent(true);
      setTimeout(() => {
        setOpen(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
      }, 1500);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadPdf() {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, contentHtml, action: "download_pdf" }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = "demand-letter.pdf";
        a.click();
      } finally {
        URL.revokeObjectURL(url);
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    const text = contentHtml
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) {
      setStep("pick");
      setContentHtml("");
      setSent(false);
      setCopied(false);
    }
  }

  const templateEntries = Object.entries(DEMAND_LETTER_TEMPLATES);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <button
            type="button"
            className="group inline-flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-destructive transition-all hover:border-destructive/60 hover:bg-destructive/15"
          >
            $ demand_letter
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        }
      />
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] max-w-4xl overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl ring-0 sm:max-w-4xl"
      >
        <WindowChrome
          title={`~/payshield/invoices/${invoiceId.slice(0, 8)}/demand-letter`}
          tag={step === "pick" ? "draft" : sent ? "sent" : "edit"}
          tagTone={step === "pick" ? "muted" : sent ? "primary" : "destructive"}
          live={loading}
        />

        <div className="max-h-[calc(90vh-3rem)] overflow-y-auto p-5">
          {step === "pick" && (
            <div className="flex flex-col gap-4">
              <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // pick a template · {templateEntries.length} available
              </div>
              <div className="flex flex-col gap-2.5">
                {templateEntries.map(([key, tmpl], idx) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handlePickTemplate(key)}
                    disabled={loading}
                    className="group rounded-md border border-border/60 bg-background/30 p-4 text-left transition-all hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/70">
                        [{String(idx + 1).padStart(2, "0")}]
                      </span>
                      <span className="font-[family-name:var(--font-tech-mono)] text-[12px] uppercase tracking-widest text-foreground">
                        {tmpl.name}
                      </span>
                      <span
                        aria-hidden
                        className="ml-auto text-primary/60 opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        →
                      </span>
                    </div>
                    <p className="mt-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                      // {tmpl.description}
                    </p>
                  </button>
                ))}
              </div>
              <div className="flex justify-end border-t border-dashed border-border/50 pt-3">
                <button
                  type="button"
                  onClick={() => handleOpenChange(false)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground"
                >
                  $ cancel
                </button>
              </div>
            </div>
          )}

          {step === "edit" && (
            <div className="flex flex-col gap-4">
              {sent ? (
                <div className="flex items-center justify-center gap-2 py-12 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-tertiary">
                  <CheckIcon className="size-4" />
                  $ demand_letter_sent ✓
                </div>
              ) : (
                <>
                  <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                    // review · edit · then send_or_download
                  </div>

                  <div className="h-96 overflow-hidden rounded-md border border-border/60 bg-background/30">
                    <DocumentEditor
                      initialHtml={contentHtml}
                      onSave={async (html) => setContentHtml(html)}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border/50 pt-3">
                    <button
                      type="button"
                      onClick={() => setStep("pick")}
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      ← $ back
                    </button>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleCopy}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {copied ? "$ copied ✓" : "$ copy_text"}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        $ download_pdf
                      </button>
                      <button
                        type="button"
                        onClick={handleSendEmail}
                        disabled={loading}
                        className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {loading ? "$ sending..." : "$ send_via_email"}
                        <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                          →
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
