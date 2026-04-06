"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import { PaperAirplaneIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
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

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        {canSend && (
          <Button
            variant="outline"
            onClick={handleSend}
            disabled={sendLoading}
          >
            <PaperAirplaneIcon className="size-4" data-icon="inline-start" />
            {sendLoading ? "Sending..." : "Send Invoice"}
          </Button>
        )}
        {canMarkPaid && (
          <Button
            className="bg-tertiary text-tertiary-foreground hover:bg-tertiary/90"
            onClick={handleMarkPaid}
            disabled={paidLoading}
          >
            <CheckCircleIcon className="size-4" data-icon="inline-start" />
            {paidLoading ? "Updating..." : "Mark Paid"}
          </Button>
        )}
      </div>
    </div>
  );
}
