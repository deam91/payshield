"use client";

import { trackEvent } from "@/components/analytics/track";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Intent =
  | "update_card"
  | "view_invoices"
  | "cancel"
  | null;

type CancelReason =
  | "too_expensive"
  | "not_using_enough"
  | "missing_feature"
  | "switching_competitor"
  | "technical_issues"
  | "temporary"
  | "business_closed"
  | "other";

const CANCEL_REASONS: { value: CancelReason; label: string }[] = [
  { value: "too_expensive", label: "Too expensive" },
  { value: "not_using_enough", label: "Not using it enough" },
  { value: "missing_feature", label: "Missing a feature I need" },
  { value: "switching_competitor", label: "Switching to another tool" },
  { value: "technical_issues", label: "Technical issues / bugs" },
  { value: "temporary", label: "Temporary — don't need it right now" },
  { value: "business_closed", label: "Business closed or changed" },
  { value: "other", label: "Something else" },
];

const primaryBtnClass =
  "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50";
const ghostBtnClass =
  "inline-flex items-center justify-center gap-2 rounded-md border border-border/60 bg-background/40 px-4 py-2.5 text-sm text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:opacity-50";

export default function ManageSubscriptionPage() {
  const router = useRouter();
  const [intent, setIntent] = useState<Intent>(null);
  const [reason, setReason] = useState<CancelReason | null>(null);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openStripePortal() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error ?? "Could not open billing portal.");
        setLoading(false);
      }
    } catch {
      setError("Could not open billing portal.");
      setLoading(false);
    }
  }

  function handleIntent(next: Intent) {
    setIntent(next);
    if (next === "update_card" || next === "view_invoices") {
      trackEvent("manage_subscription_intent", "billing", next);
      openStripePortal();
    } else if (next === "cancel") {
      trackEvent("cancel_intent_started", "churn", "manage_subscription");
    }
  }

  function handleConfirmCancel() {
    if (!reason) return;
    trackEvent("cancel_reason_submitted", "churn", reason);
    // Fire-and-forget reason capture so we have it even if Stripe portal flow
    // fails or the user closes the tab. PostHog person-level prop survives.
    fetch("/api/account/cancel-reason", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, comment: comment.trim() || null }),
    }).catch(() => {});
    openStripePortal();
  }

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          //13 - manage.subscription
        </div>
        <h1 className="text-[clamp(1.5rem,3vw,2.25rem)] font-semibold leading-tight tracking-tight">
          Manage your subscription
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          What brings you here today?
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Intent selection */}
        {intent === null && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/account/manage"
              tag="choose_one"
              tagTone="muted"
            />
            <div className="flex flex-col gap-2 p-5">
              <IntentCard
                label="Update payment method"
                desc="Replace your card on file or change billing details."
                onClick={() => handleIntent("update_card")}
                disabled={loading}
              />
              <IntentCard
                label="View past invoices"
                desc="Download receipts and tax-ready PDFs."
                onClick={() => handleIntent("view_invoices")}
                disabled={loading}
              />
              <IntentCard
                label="Cancel my Pro subscription"
                desc="Downgrade to Free at the end of the current billing period."
                onClick={() => handleIntent("cancel")}
                disabled={loading}
                tone="destructive"
              />
            </div>
            <div className="border-t border-border/60 bg-background/40 px-5 py-3">
              <Link
                href="/account"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ← back to account
              </Link>
            </div>
          </TerminalCard>
        )}

        {/* Cancel reason */}
        {intent === "cancel" && (
          <TerminalCard className="border-destructive/40">
            <WindowChrome
              title="~/payshield/account/cancel"
              tag="reason"
              tagTone="destructive"
            />
            <div className="space-y-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // help_us_understand
                </p>
                <h2 className="text-xl font-semibold tracking-tight">
                  What&rsquo;s the main reason?
                </h2>
                <p className="text-sm text-muted-foreground">
                  We read every answer. No follow-up sales email — promise.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                {CANCEL_REASONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setReason(r.value)}
                    className={cn(
                      "flex items-center gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                      reason === r.value
                        ? "border-primary/60 bg-primary/10 text-foreground"
                        : "border-border/60 bg-background/30 text-muted-foreground hover:border-border hover:bg-background/60 hover:text-foreground"
                    )}
                  >
                    <span aria-hidden className="text-primary/60">
                      {reason === r.value ? "[*]" : "[ ]"}
                    </span>
                    {r.label}
                  </button>
                ))}
              </div>

              {reason && (
                <div className="space-y-2">
                  <label
                    htmlFor="cancel-comment"
                    className="text-sm font-medium text-foreground"
                  >
                    Anything else you want to share? (optional)
                  </label>
                  <textarea
                    id="cancel-comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What was missing, what would have made it work, what we should fix…"
                    rows={3}
                    className="w-full rounded-md border border-border/60 bg-background/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIntent(null);
                    setReason(null);
                    setComment("");
                  }}
                  className={ghostBtnClass}
                >
                  ← never mind, keep my subscription
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  disabled={!reason || loading}
                  className={cn(primaryBtnClass, "bg-destructive hover:bg-destructive/90")}
                >
                  {loading ? "Opening Stripe…" : "Continue to cancellation →"}
                </button>
              </div>
            </div>
          </TerminalCard>
        )}
      </div>
    </div>
  );
}

function IntentCard({
  label,
  desc,
  onClick,
  disabled,
  tone = "default",
}: {
  label: string;
  desc: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "default" | "destructive";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group flex flex-col items-start gap-1 rounded-md border px-4 py-3 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50",
        tone === "destructive"
          ? "border-border/60 bg-background/30 hover:border-destructive/50 hover:bg-destructive/[0.04]"
          : "border-border/60 bg-background/30 hover:border-primary/50 hover:bg-primary/[0.04]"
      )}
    >
      <span
        className={cn(
          "text-sm font-medium",
          tone === "destructive"
            ? "text-foreground group-hover:text-destructive"
            : "text-foreground"
        )}
      >
        {label}
      </span>
      <span className="text-xs text-muted-foreground">{desc}</span>
    </button>
  );
}
