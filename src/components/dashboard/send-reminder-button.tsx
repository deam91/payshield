"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { PaperAirplaneIcon, CheckIcon, ArrowPathIcon, ExclamationCircleIcon } from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface SendReminderButtonProps {
  invoiceId: string;
}

export function SendReminderButton({ invoiceId }: SendReminderButtonProps) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function handleClick() {
    setStatus("loading");
    try {
      const res = await fetch("/api/invoice/send-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });

      if (res.ok) {
        setStatus("success");
        setTimeout(() => {
          setStatus("idle");
          queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
        }, 1500);
      } else {
        setStatus("error");
        toast.error("Failed to send reminder");
        setTimeout(() => setStatus("idle"), 2000);
      }
    } catch {
      setStatus("error");
      toast.error("Failed to send reminder");
      setTimeout(() => setStatus("idle"), 2000);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={status === "loading" || status === "success"}
      className="text-xs font-semibold text-primary hover:text-foreground transition-colors flex items-center gap-1 disabled:opacity-50"
    >
      <AnimatePresence mode="wait">
        {status === "loading" ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-1"
          >
            <ArrowPathIcon className="size-3 animate-spin" />
            Sending...
          </motion.span>
        ) : status === "success" ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-1"
          >
            <CheckIcon className="size-3 text-tertiary" />
            Sent
          </motion.span>
        ) : status === "error" ? (
          <motion.span
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-1"
          >
            <ExclamationCircleIcon className="size-3 text-destructive" />
            Failed
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-1"
          >
            <PaperAirplaneIcon className="size-3" />
            Reminder
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
