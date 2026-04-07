"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import type { Invoice } from "@/types";
import { toast } from "sonner";

interface InvoiceActionsProps {
  invoice: Invoice;
}

export function InvoiceActions({ invoice }: InvoiceActionsProps) {
  const queryClient = useQueryClient();
  const [sendLoading, setSendLoading] = useState(false);
  const [paidLoading, setPaidLoading] = useState(false);

  const canSend = invoice.status === "draft" || invoice.status === "overdue";
  const canMarkPaid = invoice.status !== "paid" && invoice.status !== "cancelled";

  async function handleSend() {
    setSendLoading(true);
    try {
      const res = await fetch("/api/invoice/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to send invoice");
      }
      toast.success("Invoice sent");
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSendLoading(false);
    }
  }

  async function handleMarkPaid() {
    setPaidLoading(true);
    try {
      const res = await fetch("/api/invoice/mark-paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to mark as paid");
      }
      toast.success("Invoice marked as paid");
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setPaidLoading(false);
    }
  }

  if (!canSend && !canMarkPaid) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canSend && (
        <button
          type="button"
          onClick={handleSend}
          disabled={sendLoading}
          className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sendLoading ? "$ sending..." : "$ send_invoice"}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      )}
      {canMarkPaid && (
        <button
          type="button"
          onClick={handleMarkPaid}
          disabled={paidLoading}
          className="group inline-flex items-center gap-2 rounded-md border border-tertiary/40 bg-tertiary/10 px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-tertiary transition-all hover:border-tertiary/60 hover:bg-tertiary/15 hover:shadow-[0_0_32px_-6px] hover:shadow-tertiary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {paidLoading ? "$ updating..." : "$ mark_as_paid"}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      )}
    </div>
  );
}
