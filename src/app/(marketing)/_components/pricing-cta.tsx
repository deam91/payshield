"use client";

import { Button } from "@/components/ui/button";
import { trackEvent } from "@/components/analytics/track";

interface PricingCtaProps {
  tier: "free" | "pro";
  label: string;
}

export function PricingCta({ tier, label }: PricingCtaProps) {
  function handleClick() {
    trackEvent("pricing_cta_click", "marketing", tier);
    const target = document.getElementById("waitlist");
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <Button
      type="button"
      variant={tier === "pro" ? "default" : "outline"}
      className="mt-6 w-full"
      onClick={handleClick}
    >
      {label}
    </Button>
  );
}
