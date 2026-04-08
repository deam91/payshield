"use client";

import { trackEvent } from "@/components/analytics/track";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

type Source = "hero" | "cta-band" | "footer";

interface WaitlistFormProps {
  source: Source;
  placeholder?: string;
  buttonLabel?: string;
  className?: string;
}

export function WaitlistForm({
  source,
  placeholder = "your@email.com",
  buttonLabel = "Join waitlist",
  className,
}: WaitlistFormProps) {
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
      <div className={className}>
        <p className="text-sm text-muted-foreground">
          Thanks - we&apos;ll email you as soon as your spot opens.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={placeholder}
          aria-label="Email address"
          className="h-10 sm:max-w-xs"
          disabled={loading}
        />
        <Button type="submit" size="lg" disabled={loading || !email.trim()}>
          {loading ? "Joining..." : buttonLabel}
        </Button>
      </div>
    </form>
  );
}
