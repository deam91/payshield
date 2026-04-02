"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import type { ContractStatus } from "@/types";
import { ArrowRightIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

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
  draft: "Mark as Sent",
  sent: "Mark as Signed by Client",
  signing_pending: "Mark as Signed by Client",
  signed_by_client: "Mark as Signed by Both",
  signed_by_both: "Mark as Active",
  active: "Mark as Completed",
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
  const [error, setError] = useState<string | null>(null);

  const nextStatus = statusFlow[currentStatus];

  if (!nextStatus) return null;

  function handleAdvance() {
    setError(null);
    startTransition(async () => {
      const supabase = createClient();
      const updates: Record<string, unknown> = { status: nextStatus };

      if (nextStatus === "sent") {
        updates.sent_at = new Date().toISOString();
      } else if (nextStatus === "signed_by_client") {
        updates.client_signed_at = new Date().toISOString();
      } else if (nextStatus === "signed_by_both") {
        updates.user_signed_at = new Date().toISOString();
      }

      const { error: updateError } = await supabase
        .from("contracts")
        .update(updates)
        .eq("id", contractId);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    });
  }

  return (
    <div className="space-y-2">
      <Button
        onClick={handleAdvance}
        disabled={isPending}
        className="bg-primary-container text-primary-foreground hover:bg-primary-container/90"
      >
        {isPending ? (
          <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
        ) : (
          <ArrowRightIcon className="size-4" data-icon="inline-start" />
        )}
        {statusActionLabels[currentStatus]}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
