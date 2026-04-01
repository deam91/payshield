"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownTrayIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

interface InvoiceDownloadButtonProps {
  invoiceId: string;
  pdfUrl: string | null;
}

export function InvoiceDownloadButton({
  invoiceId,
  pdfUrl,
}: InvoiceDownloadButtonProps) {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);

  async function handleClick() {
    if (pdfUrl) {
      window.open(pdfUrl, "_blank");
      return;
    }

    // Generate PDF first, then download
    setGenerating(true);
    try {
      const res = await fetch("/api/invoice/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });

      if (!res.ok) throw new Error("Failed to generate PDF");

      const data = await res.json();
      if (data.pdf_url) {
        window.open(data.pdf_url, "_blank");
        router.refresh();
      }
    } catch {
      // Silently fail — user can retry
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={generating}
      className="px-4 py-2 rounded-xl bg-surface-highest text-foreground text-sm font-semibold hover:bg-accent transition-all flex items-center gap-2 disabled:opacity-50"
    >
      {generating ? (
        <ArrowPathIcon className="size-4 animate-spin" />
      ) : (
        <ArrowDownTrayIcon className="size-4" />
      )}
      {generating ? "Generating..." : "Download PDF"}
    </button>
  );
}
