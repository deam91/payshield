"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import type { Invoice, ReminderStageRecord } from "@/types";

interface EscalationActionsProps {
  invoice: Invoice;
  reminders: ReminderStageRecord[];
  isPro: boolean;
}

const STAGE_TONE: Record<number, string> = {
  4: "border-amber-400/40 bg-amber-400/10 text-amber-500 hover:border-amber-400/60 hover:bg-amber-400/15",
  5: "border-destructive/40 bg-destructive/10 text-destructive hover:border-destructive/60 hover:bg-destructive/15",
};

const STAGE_LABEL: Record<number, string> = {
  4: "skip_to_late_fee_warning",
  5: "skip_to_demand_letter",
};

export function EscalationActions({ invoice, reminders, isPro }: EscalationActionsProps) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState<number | null>(null);

  if (invoice.status === "paid" || invoice.status === "cancelled" || invoice.status === "draft") return null;

  const sentStages = new Set(reminders.filter((r) => r.sent_at).map((r) => r.stage_number));
  const highestSent = Math.max(0, ...sentStages);

  async function handleSkipTo(stageNumber: number) {
    setLoading(stageNumber);
    try {
      const res = await fetch("/api/invoice/skip-to-stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id, stageNumber }),
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
      }
    } finally {
      setLoading(null);
    }
  }

  const availableSkips = [4, 5].filter((s) => s > highestSent && isPro);

  if (availableSkips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {availableSkips.map((stage) => (
        <button
          key={stage}
          type="button"
          onClick={() => handleSkipTo(stage)}
          disabled={loading !== null}
          className={`group inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-all disabled:cursor-not-allowed disabled:opacity-60 ${STAGE_TONE[stage]}`}
        >
          {loading === stage ? "$ sending..." : `$ ${STAGE_LABEL[stage]}`}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      ))}
    </div>
  );
}
