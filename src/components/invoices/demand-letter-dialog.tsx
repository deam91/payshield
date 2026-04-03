"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DocumentEditor } from "@/components/ui/document-editor";
import { DEMAND_LETTER_TEMPLATES } from "@/lib/demand-letters/templates";
import {
  DocumentTextIcon,
  ArrowDownTrayIcon,
  EnvelopeIcon,
  DocumentDuplicateIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";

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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <DocumentTextIcon className="size-3.5" data-icon="inline-start" />
            Demand Letter
          </Button>
        }
      />
      <DialogContent className="max-w-4xl sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === "pick" ? "Choose a Template" : "Review & Send"}
          </DialogTitle>
        </DialogHeader>

        {step === "pick" && (
          <div className="space-y-3">
            {Object.entries(DEMAND_LETTER_TEMPLATES).map(([key, tmpl]) => (
              <button
                key={key}
                onClick={() => handlePickTemplate(key)}
                disabled={loading}
                className="w-full text-left rounded-lg border p-4 hover:bg-surface-low transition-colors disabled:opacity-50"
              >
                <div className="font-medium">{tmpl.name}</div>
                <div className="text-sm text-muted-foreground">{tmpl.description}</div>
              </button>
            ))}
          </div>
        )}

        {step === "edit" && (
          <div className="space-y-4">
            {sent ? (
              <div className="flex items-center justify-center gap-2 py-8 text-tertiary">
                <CheckIcon className="size-5" />
                <span className="font-medium">Demand letter sent</span>
              </div>
            ) : (
              <>
                {/* Inline document editor */}
                <div className="h-96 rounded-lg border overflow-hidden">
                  <DocumentEditor
                    initialHtml={contentHtml}
                    onSave={async (html) => setContentHtml(html)}
                  />
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={handleSendEmail}
                    disabled={loading}
                    className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                  >
                    <EnvelopeIcon className="size-3.5" data-icon="inline-start" />
                    {loading ? "Sending…" : "Send via Email"}
                  </Button>
                  <Button variant="outline" onClick={handleDownloadPdf} disabled={loading}>
                    <ArrowDownTrayIcon className="size-3.5" data-icon="inline-start" />
                    Download PDF
                  </Button>
                  <Button variant="outline" onClick={handleCopy} disabled={loading}>
                    {copied ? (
                      <>
                        <CheckIcon className="size-3.5" data-icon="inline-start" />
                        Copied
                      </>
                    ) : (
                      <>
                        <DocumentDuplicateIcon className="size-3.5" data-icon="inline-start" />
                        Copy Text
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
