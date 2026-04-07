"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { toast } from "sonner";
import { calculateLateFee } from "@/lib/late-fees";

interface ApplyLateFeeButtonProps {
  invoiceId: string;
  invoiceAmount: number;
  lateFeeType: "flat" | "percentage";
  lateFeeValue: number;
  currency: string;
}

export function ApplyLateFeeButton({
  invoiceId,
  invoiceAmount,
  lateFeeType,
  lateFeeValue,
  currency,
}: ApplyLateFeeButtonProps) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const previewFee = calculateLateFee(invoiceAmount, lateFeeType, lateFeeValue);

  if (previewFee === 0) return null;

  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(previewFee);

  async function handleApply() {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/apply-late-fee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to apply late fee");
      }
      toast.success(`Late fee of ${formatted} applied`);
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply late fee");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleApply}
      disabled={loading}
      className="group inline-flex w-full items-center justify-center gap-2 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-amber-500 transition-all hover:border-amber-400/60 hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? "$ applying..." : `$ apply_late_fee (${formatted})`}
      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </button>
  );
}
