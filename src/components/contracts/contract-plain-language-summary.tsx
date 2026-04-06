"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import { SparklesIcon, LockClosedIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export interface ContractPlainLanguageSummaryProps {
  contractId: string | null;
  initialSummary: string | null;
  disabled?: boolean;
}

export function ContractPlainLanguageSummary({
  contractId,
  initialSummary,
  disabled = false,
}: ContractPlainLanguageSummaryProps) {
  const [summary, setSummary] = useState<string | null>(initialSummary);
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    if (!contractId || disabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/contracts/generate-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contract_id: contractId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          data?.error === "upgrade_required"
            ? "Upgrade to Pro to use AI summary."
            : data?.error ?? "Failed to generate summary."
        );
        return;
      }
      setSummary(data.summary ?? null);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (disabled) {
    return (
      <div className="rounded-xl border bg-surface-low p-6 flex flex-col items-center justify-center gap-3 text-center min-h-[120px]">
        <LockClosedIcon className="size-5 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">Plain language summary</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Upgrade to Pro to generate an AI-powered plain language summary of
            your contract.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-surface-low p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SparklesIcon className="size-4 text-primary shrink-0" />
          <span className="text-sm font-medium">Plain language summary</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleGenerate}
          disabled={loading || !contractId}
        >
          {loading ? (
            <ArrowPathIcon className="size-3.5 animate-spin" data-icon="inline-start" />
          ) : (
            <SparklesIcon className="size-3.5" data-icon="inline-start" />
          )}
          {summary ? "Regenerate" : "Generate summary"}
        </Button>
      </div>

      {!contractId && !summary && (
        <p className="text-xs text-muted-foreground">
          Save the contract first, then generate a plain language summary.
        </p>
      )}

      {summary && (
        <div className="prose prose-sm max-w-none text-sm text-foreground/80">
          <Markdown>{summary}</Markdown>
        </div>
      )}
    </div>
  );
}
