"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckIcon, BoltIcon } from "@heroicons/react/24/outline";

const FREE_FEATURES = [
  "Up to 5 clients",
  "Up to 10 invoices/month",
  "Basic invoice templates",
  "Email reminders (3-stage)",
  "Time tracking",
  "Expense tracking",
];

const PRO_FEATURES = [
  "Unlimited clients",
  "Unlimited invoices",
  "Custom branding & templates",
  "5-stage escalation (reminders → late fees → demand letters)",
  "AI demand letter templates",
  "Contract e-signatures (DocuSign / Dropbox Sign)",
  "Data export (CSV + PDF)",
  "Priority support",
];

type BillingInterval = "monthly" | "yearly";

export default function UpgradePage() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loading, setLoading] = useState(false);

  const price = interval === "monthly" ? "$12.99" : "$99.99";
  const period = interval === "monthly" ? "/mo" : "/yr";
  const savings = interval === "yearly" ? "Save $55.89/yr" : null;

  async function handleUpgrade() {
    setLoading(true);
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
        <h1 className="text-2xl font-bold tracking-tight">
          Upgrade to Pro
        </h1>
        <p className="mt-2 text-muted-foreground">
          Unlock the full power of PayShield for your freelance business.
        </p>
      </div>

      {/* Billing toggle */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => setInterval("monthly")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            interval === "monthly"
              ? "bg-primary-container text-on-primary-container"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Monthly
        </button>
        <button
          onClick={() => setInterval("yearly")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            interval === "yearly"
              ? "bg-primary-container text-on-primary-container"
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
        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Free</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Get started with the essentials
          </p>
          <p className="mt-4 text-3xl font-bold">
            $0<span className="text-base font-normal text-muted-foreground">/mo</span>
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
        <div className="relative rounded-xl border-2 border-primary bg-card p-6">
          <div className="absolute -top-3 left-4">
            <Badge className="bg-primary-container text-on-primary-container hover:bg-primary-container">
              Recommended
            </Badge>
          </div>
          <h2 className="text-lg font-semibold">Pro</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything you need to get paid faster
          </p>
          <p className="mt-4 text-3xl font-bold">
            {price}
            <span className="text-base font-normal text-muted-foreground">
              {period}
            </span>
          </p>
          <Button
            className="mt-6 w-full bg-primary-container hover:bg-primary-container/90"
            onClick={handleUpgrade}
            disabled={loading}
          >
            <BoltIcon className="size-4" data-icon="inline-start" />
            {loading ? "Redirecting..." : "Upgrade to Pro"}
          </Button>
          <ul className="mt-6 space-y-3">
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
