"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckIcon, BoltIcon } from "@heroicons/react/24/outline";
import { trackEvent } from "@/components/analytics/google-analytics";

const FREE_FEATURES = [
  "Profile & public portfolio page",
  "Up to 2 case studies",
  "Up to 10 specialty tags",
  "3 invoices / month",
  "1 contract / month",
  "Up to 3 active projects",
  "5 milestones per project",
  "Client portal (token-based, no login required)",
  "1-stage invoice reminders",
  "Time & expense tracking",
];

const PRO_FEATURES = [
  "Unlimited invoices, contracts & projects",
  "Unlimited case studies & specialty tags",
  "Proposal builder with auto-flow (proposal → contract → project)",
  "Contract clause library & freelancer presets",
  "AI plain-language contract summaries",
  "Proof-of-work shareable cards",
  "Unlimited milestones & change orders",
  "5-stage escalation (reminders → late fees → demand letters)",
  "AI demand letter templates",
  "E-signatures (DocuSign / Dropbox Sign)",
  "CSV + PDF data export",
  "Priority support",
];

type BillingInterval = "monthly" | "yearly";

export default function UpgradePage() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loading, setLoading] = useState(false);

  const price = interval === "monthly" ? "€19" : "€190";
  const period = interval === "monthly" ? "/mo" : "/yr";
  const savings = interval === "yearly" ? "Save €38/yr" : null;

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

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      // Error is visible via loading state reset
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Upgrade to Pro</h1>
        <p className="mt-2 text-muted-foreground">
          Stop hitting limits. Get unlimited invoices, contracts, and projects — plus AI tools, 5-stage reminders, and more.
        </p>
      </div>

      {/* Billing toggle */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => setInterval("monthly")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            interval === "monthly"
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Monthly
        </button>
        <button
          onClick={() => setInterval("yearly")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            interval === "yearly"
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Yearly
          {savings && (
            <Badge className="ml-2 bg-green-100 text-green-700 hover:bg-green-100">
              {savings}
            </Badge>
          )}
        </button>
      </div>

      {/* Plans comparison */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Free tier */}
        <div className="rounded-xl border bg-surface-low p-6">
          <h2 className="text-lg font-semibold">Free</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            For freelancers just getting started
          </p>
          <p className="mt-4 text-3xl font-bold">
            €0<span className="text-base font-normal text-muted-foreground">/mo</span>
          </p>
          <Button variant="outline" className="mt-6 w-full" disabled>
            Current Plan
          </Button>
          <ul className="mt-6 space-y-3">
            {FREE_FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        {/* Pro tier */}
        <div className="relative rounded-xl border-2 border-primary bg-surface-low p-6">
          <div className="absolute -top-3 left-4">
            <Badge className="bg-primary/10 text-primary hover:bg-primary/10">
              Recommended
            </Badge>
          </div>
          <h2 className="text-lg font-semibold">Pro</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            For established freelancers who mean business
          </p>
          <p className="mt-4 text-3xl font-bold">
            {price}
            <span className="text-base font-normal text-muted-foreground">
              {period}
            </span>
          </p>
          <Button
            className="mt-6 w-full"
            onClick={handleUpgrade}
            disabled={loading}
          >
            <BoltIcon className="size-4" data-icon="inline-start" />
            {loading ? "Redirecting..." : "Upgrade to Pro"}
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Everything in Free, plus:
          </p>
          <ul className="mt-4 space-y-3">
            {PRO_FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
