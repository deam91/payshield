"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowDownTrayIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

interface ContractDownloadButtonProps {
  contractId: string;
  pdfUrl: string | null;
}

export function ContractDownloadButton({
  contractId,
  pdfUrl,
}: ContractDownloadButtonProps) {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);

  async function handleClick() {
    if (pdfUrl) {
      window.open(pdfUrl, "_blank");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/contracts/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId }),
      });

      if (!res.ok) throw new Error("Failed to generate PDF");

      const data = await res.json();
      if (data.pdf_url) {
        window.open(data.pdf_url, "_blank");
        router.refresh();
      }
    } catch {
      // Silently fail
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Button variant="outline" onClick={handleClick} disabled={generating}>
      {generating ? (
        <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
      ) : (
        <ArrowDownTrayIcon className="size-4" data-icon="inline-start" />
      )}
      {generating ? "Generating..." : "PDF"}
    </Button>
  );
}
