"use client";

import { trackEvent } from "@/components/analytics/track";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

type Source = "hero" | "cta-band" | "footer";

interface TechWaitlistProps {
  source: Source;
  buttonLabel?: string;
}

export function TechWaitlist({ source, buttonLabel = "Join beta" }: TechWaitlistProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Try again.");
        return;
      }
      trackEvent("waitlist_signup", "marketing", source);
      if (data.already_subscribed) {
        toast.success("You're already on the list - we'll be in touch.");
      } else {
        toast.success("You're on the list. Check your inbox.");
      }
      setSuccess(true);
      setEmail("");
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3 font-mono text-[12px] text-primary">
        <span className="text-primary/60">$</span> waitlist.add -&nbsp;
        <span className="text-foreground">ok</span>
        <span className="ml-2 text-muted-foreground">
          // we&apos;ll email when your seat opens
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="group relative flex items-stretch overflow-hidden rounded-md border border-border bg-background/60 backdrop-blur-sm transition-colors focus-within:border-primary/60">
        <span className="flex items-center pl-3.5 font-mono text-sm text-primary/80 select-none">
          $
        </span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          disabled={loading}
          aria-label="Email address"
          className="flex-1 bg-transparent px-2.5 py-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !email.trim()}
          className="group/btn relative m-1 inline-flex items-center gap-1.5 rounded-[4px] bg-primary px-4 font-mono text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_24px_-6px] hover:shadow-primary disabled:opacity-40"
        >
          {loading ? "…" : buttonLabel}
          <span
            aria-hidden
            className="inline-block transition-transform group-hover/btn:translate-x-0.5"
          >
            →
          </span>
        </button>
      </div>
    </form>
  );
}
