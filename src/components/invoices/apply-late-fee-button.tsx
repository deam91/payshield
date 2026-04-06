"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { calculateLateFee } from "@/lib/late-fees";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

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
    <div className="pt-3 border-t border-border">
      <Button
        variant="outline"
        size="sm"
        className="w-full text-amber-600 border-amber-400/30 hover:bg-amber-400/10 dark:text-amber-400"
        onClick={handleApply}
        disabled={loading}
      >
        <ExclamationTriangleIcon className="size-3.5" data-icon="inline-start" />
        {loading ? "Applying..." : `Apply Late Fee (${formatted})`}
      </Button>
    </div>
  );
}
