"use client";

import { trackEvent } from "@/components/analytics/track";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import Link from "next/link";

interface UpgradeBannerProps {
  /** Plain context line (e.g. "You hit your invoice cap for the month"). */
  message: string;
  /** Value-led headline shown bold (e.g. "Send unlimited invoices on Pro"). */
  headline?: string;
  /** Feature name for analytics + the `?from=` trigger on /upgrade. */
  feature: string;
  /** Optional CTA override. Defaults to "Upgrade to Pro". */
  ctaLabel?: string;
}

export function UpgradeBanner({
  message,
  headline,
  feature,
  ctaLabel = "Upgrade to Pro",
}: UpgradeBannerProps) {
  return (
    <TerminalCard className="border-primary/40">
      <WindowChrome
        title={`~/payshield/${feature}/limit`}
        tag="free_tier"
        tagTone="muted"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="space-y-0.5">
          {headline && (
            <p className="text-sm font-semibold text-foreground">{headline}</p>
          )}
          <p className="text-xs text-muted-foreground">{message}</p>
        </div>
        <Link
          href={`/upgrade?from=${encodeURIComponent(feature)}`}
          onClick={() =>
            trackEvent("upgrade_prompt_click", "conversion", feature)
          }
          className="glow-primary inline-flex shrink-0 items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
        >
          {ctaLabel}
          <span aria-hidden>→</span>
        </Link>
      </div>
    </TerminalCard>
  );
}
