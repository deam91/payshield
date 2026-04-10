"use client";

import { trackEvent } from "@/components/analytics/track";
import Link from "next/link";

interface SeePricingCtaProps {
  source: string;
  label?: string;
  variant?: "primary" | "ghost";
  href?: string;
}

export function SeePricingCta({
  source,
  label = "See pricing",
  variant = "primary",
  href = "/#pricing",
}: SeePricingCtaProps) {
  return (
    <Link
      href={href}
      onClick={() => trackEvent("see_pricing_cta_click", "marketing", source)}
      className={
        variant === "primary"
          ? "group inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[12px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
          : "group inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[12px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
      }
    >
      {label}
      <span
        aria-hidden
        className="inline-block transition-transform group-hover:translate-x-0.5"
      >
        →
      </span>
    </Link>
  );
}
