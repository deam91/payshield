"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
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
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);

  async function openSignedUrl(path: string) {
    const res = await fetch(`/api/pdf/signed-url?path=${encodeURIComponent(path)}`);
    if (!res.ok) throw new Error("Failed to get download URL");
    const { url } = await res.json();
    window.open(url, "_blank");
  }

  async function handleClick() {
    if (pdfUrl) {
      setGenerating(true);
      try {
        await openSignedUrl(pdfUrl);
      } catch {
        // Silently fail
      } finally {
        setGenerating(false);
      }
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
        await openSignedUrl(data.pdf_url);
        queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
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
