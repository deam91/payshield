"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import { PaperAirplaneIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

interface ContractSendButtonProps {
  contractId: string;
}

export function ContractSendButton({ contractId }: ContractSendButtonProps) {
  const queryClient = useQueryClient();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/contracts/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to send contract");
      }

      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <Button
        onClick={handleSend}
        disabled={sending}
        className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
      >
        {sending ? (
          <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
        ) : (
          <PaperAirplaneIcon className="size-4" data-icon="inline-start" />
        )}
        {sending ? "Sending..." : "Send to Client"}
      </Button>
      {error && (
        <p className="text-xs text-destructive mt-1">{error}</p>
      )}
    </div>
  );
}
