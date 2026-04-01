"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import { ExclamationTriangleIcon, DocumentTextIcon, ForwardIcon } from "@heroicons/react/24/outline";
import type { Invoice, ReminderStageRecord } from "@/types";

interface EscalationActionsProps {
  invoice: Invoice;
  reminders: ReminderStageRecord[];
  isPro: boolean;
}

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

  const availableSkips = [
    { stage: 4, label: "Late Fee Warning", icon: ExclamationTriangleIcon },
    { stage: 5, label: "Demand Letter", icon: DocumentTextIcon },
  ].filter((s) => s.stage > highestSent && isPro);

  if (availableSkips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {availableSkips.map(({ stage, label }) => (
        <Button key={stage} variant="outline" size="sm" onClick={() => handleSkipTo(stage)} disabled={loading !== null}>
          <ForwardIcon className="size-3.5" data-icon="inline-start" />
          {loading === stage ? "Sending..." : `Skip to ${label}`}
        </Button>
      ))}
    </div>
  );
}
