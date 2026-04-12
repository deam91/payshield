"use client";

import { useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import type { ContractStatus } from "@/types";
import { toast } from "sonner";

const statusFlow: Record<ContractStatus, ContractStatus | null> = {
  draft: "sent",
  sent: "signed_by_client",
  signing_pending: "signed_by_client",
  signed_by_client: "signed_by_both",
  signed_by_both: "active",
  active: "completed",
  completed: null,
};

const statusActionLabels: Record<ContractStatus, string> = {
  draft: "mark_as_sent",
  sent: "mark_as_signed_by_client",
  signing_pending: "mark_as_signed_by_client",
  signed_by_client: "mark_as_signed_by_both",
  signed_by_both: "mark_as_active",
  active: "mark_as_completed",
  completed: "",
};

interface ContractStatusActionsProps {
  contractId: string;
  currentStatus: ContractStatus;
}

export function ContractStatusActions({
  contractId,
  currentStatus,
}: ContractStatusActionsProps) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const nextStatus = statusFlow[currentStatus];

  if (!nextStatus || currentStatus === "draft") return null;

  function handleAdvance() {
    startTransition(async () => {
      const res = await fetch("/api/contracts/advance-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Request failed" }));
        toast.error(data.error ?? "Failed to update status");
        return;
      }

      toast.success("Contract status updated");
      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    });
  }

  return (
    <button
      type="button"
      onClick={handleAdvance}
      disabled={isPending}
      className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isPending ? "$ updating..." : `$ ${statusActionLabels[currentStatus]}`}
      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </button>
  );
}
