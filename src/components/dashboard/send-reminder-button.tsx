"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Check, Loader2 } from "lucide-react";

interface SendReminderButtonProps {
  invoiceId: string;
}

export function SendReminderButton({ invoiceId }: SendReminderButtonProps) {
  const router = useRouter();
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
          router.refresh();
        }, 1500);
      } else {
        setStatus("error");
        setTimeout(() => setStatus("idle"), 2000);
      }
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={status === "loading" || status === "success"}
      className="text-xs font-semibold text-primary hover:text-foreground transition-colors flex items-center gap-1 disabled:opacity-50"
    >
      {status === "loading" && <><Loader2 className="size-3 animate-spin" /> Sending...</>}
      {status === "success" && <><Check className="size-3 text-tertiary" /> Sent</>}
      {status === "error" && <><Send className="size-3 text-destructive" /> Failed</>}
      {status === "idle" && <><Send className="size-3" /> Reminder</>}
    </button>
  );
}
