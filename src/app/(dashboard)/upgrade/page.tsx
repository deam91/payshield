"use client";

import { trackEvent } from "@/components/analytics/track";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { FREE_FEATURES, PRICING, PRO_FEATURES } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type BillingInterval = "monthly" | "yearly";

// Approximate EUR view for EU users. Display-only — Stripe still bills in USD
// (the only currency our prices are configured for). Wire real EUR prices via
// STRIPE_PRICE_*_EUR env vars before promoting EUR to a real billing option.
const USD_TO_EUR = 0.92;

// Trigger contexts that change the hero copy. Sources route here with `?from=…`
// (UsageMeter, UpgradeBanner, feature-gate clicks, in-app toasts, etc.).
const TRIGGERS: Record<
  string,
  { eyebrow: string; headline: string; sub: string }
> = {
  invoice_limit: {
    eyebrow: "// you hit the free invoice cap",
    headline: "Send your next invoice — and the next 100.",
    sub: "Pro removes the 1-invoice/month cap and starts the 5-stage chase on every one of them.",
  },
  contract_limit: {
    eyebrow: "// you hit the free contract cap",
    headline: "Lock in your next contract before the work starts.",
    sub: "Pro unlocks unlimited contracts, the clause library, and AI plain-language summaries clients actually read.",
  },
  project_limit: {
    eyebrow: "// you hit the free project cap",
    headline: "Run as many projects as you can win.",
    sub: "Pro unlocks unlimited projects, milestones, and change orders — wired into your invoices automatically.",
  },
  escalation_locked: {
    eyebrow: "// 5-stage escalation is a pro feature",
    headline: "The chase that runs without you.",
    sub: "Five stages, jurisdiction-aware statutory math, demand letters generated automatically — on every invoice.",
  },
  demand_letter: {
    eyebrow: "// ai demand letter templates",
    headline: "Stop ghostwriting demand letters at midnight.",
    sub: "Pro generates the right tone, the right statute, the right amount — on the right day.",
  },
  proposal_locked: {
    eyebrow: "// proposals are a pro feature",
    headline: "Win the work before someone else does.",
    sub: "Pro unlocks the proposal builder — auto-flowing into a contract and project with one click. No re-typing client info.",
  },
  milestone_limit: {
    eyebrow: "// milestones capped on free",
    headline: "Track every milestone on every project.",
    sub: "Free caps milestones at 3 per project. Pro removes the cap and ties each milestone to its invoice.",
  },
  case_study_limit: {
    eyebrow: "// case studies capped on free",
    headline: "Show the work that wins you clients.",
    sub: "Free includes 1 case study. Pro removes the cap so your portfolio matches your résumé.",
  },
  specialty_limit: {
    eyebrow: "// specialties capped on free",
    headline: "Tell clients exactly what you do.",
    sub: "Pro lets you stack unlimited specialty tags so the matcher routes the right work to you.",
  },
  account: {
    eyebrow: "// upgrade your account",
    headline: "Pro pays for itself the first time you collect.",
    sub: "Unlimited invoices, contracts, projects, proposals — and the 5-stage chase that makes Pro pay for itself.",
  },
  usage_meter: {
    eyebrow: "// usage approaching free cap",
    headline: "Pro pays for itself the first time you collect.",
    sub: "$19/mo ≈ what one client owes in unpaid statutory interest on a single overdue invoice.",
  },
};

const DEFAULT_TRIGGER = {
  eyebrow: "// upgrade to pro",
  headline: "Pro pays for itself the first time you collect.",
  sub: "$19/mo ≈ what one client legally owes you in unpaid statutory interest on a single overdue invoice. Stop leaving it on the table.",
};

// 5-stage escalation block — the wedge, surfaced as a visual instead of buried.
const ESCALATION_STAGES = [
  { day: "day 1", label: "friendly nudge", desc: "polite reminder, no pressure" },
  { day: "day 7", label: "firm reminder", desc: "statutory interest added" },
  { day: "day 14", label: "final demand", desc: "recovery fee included" },
  { day: "day 30", label: "demand letter", desc: "auto-generated, ready to send" },
  { day: "day 60", label: "small claims prep", desc: "filing packet assembled" },
];

const primaryBtnClass =
  "group glow-primary inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border/60 bg-background/40 px-4 py-2.5 text-sm text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60";

export default function UpgradePage() {
  const params = useSearchParams();
  const fromKey = params.get("from") ?? "";
  const trigger = TRIGGERS[fromKey] ?? DEFAULT_TRIGGER;

  const [interval, setInterval] = useState<BillingInterval>("yearly");
  const [showEurApprox, setShowEurApprox] = useState(false);
  const [loading, setLoading] = useState(false);

  // Display the "≈ €X/mo" hint for EU users, since pricing is billed in USD.
  // Lets EU freelancers eyeball the local-currency cost without overstating it
  // as "EUR pricing" (which we don't offer yet).
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    if (tz.startsWith("Europe/") || tz === "Atlantic/Canary") {
      setShowEurApprox(true);
    }
  }, []);

  const monthlyAmount = PRICING.proMonthly;
  const yearlyAmount = PRICING.proYearly;
  const yearlySavings = PRICING.yearlySavings;
  const effectiveMonthly = useMemo(
    () => (yearlyAmount / 12).toFixed(2),
    [yearlyAmount]
  );
  const eurApproxMonthly = useMemo(
    () => Math.round(monthlyAmount * USD_TO_EUR),
    [monthlyAmount]
  );
  const eurApproxYearly = useMemo(
    () => Math.round(yearlyAmount * USD_TO_EUR),
    [yearlyAmount]
  );

  const displayPrice =
    interval === "monthly" ? `$${monthlyAmount}` : `$${yearlyAmount}`;
  const displayPeriod = interval === "monthly" ? "/mo" : "/yr";
  const eurApprox = interval === "monthly" ? eurApproxMonthly : eurApproxYearly;

  // Once-track the trigger source for funnel analysis.
  useEffect(() => {
    if (fromKey) trackEvent("upgrade_view", "conversion", fromKey);
  }, [fromKey]);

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
    <div className="flex flex-col gap-10 p-6 md:p-8">
      {/* Hero */}
      <div className="fade-up space-y-4">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          {trigger.eyebrow}
        </div>
        <h1 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.025em]">
          {trigger.headline}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          {trigger.sub}
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
        {/* 5-stage escalation — the wedge */}
        <section className="space-y-4">
          <div className="space-y-1">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/70">
              // pro · the chase that runs without you
            </p>
            <h2 className="text-xl font-semibold tracking-tight">
              5-stage escalation, on every invoice
            </h2>
          </div>
          <div className="grid gap-2 md:grid-cols-5">
            {ESCALATION_STAGES.map((stage, i) => (
              <div
                key={stage.label}
                className="space-y-1.5 rounded-md border border-primary/20 bg-primary/[0.04] p-3"
              >
                <div className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/60">
                  <span>0{i + 1}</span>
                  <span>{stage.day}</span>
                </div>
                <p className="text-sm font-medium text-foreground">
                  {stage.label}
                </p>
                <p className="text-xs text-muted-foreground">{stage.desc}</p>
              </div>
            ))}
          </div>
          <figure className="rounded-md border border-border/40 bg-surface-low/40 p-4">
            <blockquote className="text-sm leading-relaxed text-muted-foreground">
              &ldquo;I&rsquo;ve written off more money in late fees than I spent
              on my first laptop. The worst part? I never sent a single demand
              letter because I didn&rsquo;t know how.&rdquo;
            </blockquote>
            <figcaption className="mt-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // james — full-stack dev, london
            </figcaption>
          </figure>
        </section>

        {/* Billing toggle */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-background/40 p-1">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={cn(
                "rounded-sm px-3 py-1.5 text-xs font-medium transition-colors",
                interval === "monthly"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={cn(
                "inline-flex items-center gap-2 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors",
                interval === "yearly"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Yearly
              <span className="rounded-sm border border-tertiary/40 bg-tertiary/10 px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-wider text-tertiary">
                save ${yearlySavings}
              </span>
            </button>
          </div>
        </div>

        {/* Plans — Pro is visually dominant */}
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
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
                <h3 className="text-lg font-semibold tracking-tight">Free</h3>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-semibold tracking-tight text-foreground">
                  $0
                </span>
                <span className="text-xs uppercase tracking-widest text-muted-foreground">
                  /mo
                </span>
              </div>
              <button type="button" disabled className={ghostBtnClass}>
                Current plan
              </button>
              <ul className="flex flex-col gap-1.5">
                {FREE_FEATURES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 rounded-md border border-border/60 bg-background/30 px-3 py-2 text-xs text-muted-foreground"
                  >
                    <span aria-hidden className="mt-0.5 text-primary/50">›</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </TerminalCard>

          {/* Pro — dominant card */}
          <TerminalCard className="border-primary/40 shadow-[0_0_60px_-20px_rgba(184,195,255,0.45)]">
            <WindowChrome
              title="~/payshield/plans/pro"
              tag="most popular"
              tagTone="primary"
            />
            <div className="flex flex-col gap-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/70">
                  // for_freelancers_who_actually_get_stiffed
                </p>
                <h3 className="text-lg font-semibold tracking-tight text-foreground">
                  Pro
                </h3>
              </div>
              <div className="space-y-1">
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-semibold tracking-tight text-foreground">
                    {displayPrice}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">
                    {displayPeriod}
                  </span>
                  {showEurApprox && (
                    <span className="ml-2 text-xs text-muted-foreground/70">
                      ≈ €{eurApprox}
                      {displayPeriod}
                    </span>
                  )}
                </div>
                {interval === "yearly" && (
                  <p className="text-xs text-muted-foreground">
                    ${effectiveMonthly}/mo when paid annually · save $
                    {yearlySavings}/yr
                  </p>
                )}
                {interval === "monthly" && (
                  <p className="text-xs text-muted-foreground">
                    Switch to yearly to save ${yearlySavings}/yr ($
                    {effectiveMonthly}/mo)
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground/60">
                  Billed in USD · taxes calculated at checkout
                </p>
              </div>
              <button
                type="button"
                onClick={handleUpgrade}
                disabled={loading}
                className={primaryBtnClass}
              >
                {loading ? "Redirecting to checkout…" : "Upgrade to Pro"}
                <span
                  aria-hidden
                  className="transition-transform group-hover:translate-x-0.5"
                >
                  →
                </span>
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Cancel anytime · No card on Free
              </p>
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
                // everything_in_free · plus
              </p>
              <ul className="flex flex-col gap-1.5">
                {PRO_FEATURES.map((feature) => {
                  const isWedge =
                    feature.includes("5-stage escalation") ||
                    feature.includes("demand letter");
                  return (
                    <li
                      key={feature}
                      className={cn(
                        "flex items-start gap-2 rounded-md px-3 py-2 text-xs",
                        isWedge
                          ? "border border-primary/40 bg-primary/10 font-medium text-foreground"
                          : "border border-primary/20 bg-primary/[0.04] text-foreground/90"
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-0.5",
                          isWedge ? "text-primary" : "text-primary/60"
                        )}
                      >
                        ›
                      </span>
                      <span>{feature}</span>
                    </li>
                  );
                })}
              </ul>
              <figure className="rounded-md border border-border/40 bg-background/30 p-3">
                <blockquote className="text-xs leading-relaxed text-muted-foreground">
                  &ldquo;My biggest client paid 47 days late and acted like it
                  was normal. I ran the numbers — they owed me €310 in
                  statutory interest alone. I had no idea.&rdquo;
                </blockquote>
                <figcaption className="mt-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  // ana — brand strategist, lisbon
                </figcaption>
              </figure>
            </div>
          </TerminalCard>
        </div>

        {/* ROI anchor footer */}
        <p className="text-center text-sm text-muted-foreground">
          The math: $19/mo &times; 12 = $228/yr. One €310 statutory-interest
          claim pays for the year and leaves change.
        </p>
      </div>
    </div>
  );
}
