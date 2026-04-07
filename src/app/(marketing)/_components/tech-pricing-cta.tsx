"use client";

import { trackEvent } from "@/components/analytics/track";

interface TechPricingCtaProps {
  tier: "free" | "pro";
  label: string;
}

export function TechPricingCta({ tier, label }: TechPricingCtaProps) {
  function handleClick() {
    trackEvent("pricing_cta_click", "marketing", tier);
    const target = document.getElementById("waitlist");
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const isPro = tier === "pro";

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        isPro
          ? "group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_40px_-8px] hover:shadow-primary"
          : "group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-background/60 px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background/80"
      }
    >
      {label}
      <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </button>
  );
}
