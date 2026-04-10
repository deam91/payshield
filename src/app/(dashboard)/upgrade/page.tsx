"use client";

import { trackEvent } from "@/components/analytics/track";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { FREE_FEATURES, PRICING, PRO_FEATURES } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useState } from "react";

type BillingInterval = "monthly" | "yearly";

const primaryBtnClass =
  "group glow-primary inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border/60 bg-background/40 px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60";

export default function UpgradePage() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loading, setLoading] = useState(false);

  const price =
    interval === "monthly"
      ? `${PRICING.currency}${PRICING.proMonthly}`
      : `${PRICING.currency}${PRICING.proYearly}`;
  const period = interval === "monthly" ? "/mo" : "/yr";
  const savings =
    interval === "yearly"
      ? `save ${PRICING.currency}${PRICING.yearlySavings}/yr`
      : null;

  async function handleUpgrade() {
    setLoading(true);
    trackEvent("begin_checkout", "conversion", interval);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch {
      // visible via loading state
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //12 - upgrade.pro
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          Upgrade to <span className="text-primary">pro</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // unlimited invoices · contracts · projects · ai tools · 5-stage reminders
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {/* Billing toggle */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-background/40 p-1">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={cn(
                "rounded-sm px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-colors",
                interval === "monthly"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              [monthly]
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={cn(
                "inline-flex items-center gap-2 rounded-sm px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-colors",
                interval === "yearly"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              [yearly]
              {savings && (
                <span className="rounded-sm border border-tertiary/40 bg-tertiary/10 px-1.5 py-[1px] text-[8px] uppercase tracking-widest text-tertiary">
                  {savings}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Plans */}
        <div className="grid gap-5 md:grid-cols-2">
          {/* Free */}
          <TerminalCard>
            <WindowChrome
              title="~/payshield/plans/free"
              tag="current"
              tagTone="muted"
            />
            <div className="flex flex-col gap-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // for_freelancers_just_getting_started
                </p>
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground">
                  [plan] free
                </p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-[family-name:var(--font-tech-mono)] text-4xl font-semibold tracking-tight text-foreground">
                  {PRICING.currency}0
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                  /mo
                </span>
              </div>
              <button type="button" disabled className={ghostBtnClass}>
                $ current_plan
              </button>
              <ul className="flex flex-col gap-1.5">
                {FREE_FEATURES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 rounded-md border border-border/60 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] tracking-wide text-muted-foreground"
                  >
                    <span aria-hidden className="mt-0.5 text-primary/50">
                      ›
                    </span>
                    <span className="normal-case">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </TerminalCard>

          {/* Pro */}
          <TerminalCard className="border-primary/40">
            <WindowChrome
              title="~/payshield/plans/pro"
              tag="recommended"
              tagTone="primary"
            />
            <div className="flex flex-col gap-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // for_established_freelancers_who_mean_business
                </p>
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                  [plan] pro
                </p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-[family-name:var(--font-tech-mono)] text-4xl font-semibold tracking-tight text-foreground">
                  {price}
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                  {period}
                </span>
              </div>
              <button
                type="button"
                onClick={handleUpgrade}
                disabled={loading}
                className={primaryBtnClass}
              >
                $ {loading ? "redirecting..." : "upgrade_to_pro"}
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
              <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                // everything_in_free · plus
              </p>
              <ul className="flex flex-col gap-1.5">
                {PRO_FEATURES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] tracking-wide text-foreground/90"
                  >
                    <span aria-hidden className="mt-0.5 text-primary">
                      ›
                    </span>
                    <span className="normal-case">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </TerminalCard>
        </div>
      </div>
    </div>
  );
}
