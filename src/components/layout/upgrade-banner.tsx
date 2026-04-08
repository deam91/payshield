"use client";

import Link from "next/link";
import { trackEvent } from "@/components/analytics/track";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";

interface UpgradeBannerProps {
  /** e.g. "You've used 3 of 3 invoices this month" */
  message: string;
  /** Feature name for GA tracking */
  feature: string;
}

export function UpgradeBanner({ message, feature }: UpgradeBannerProps) {
  return (
    <TerminalCard className="border-amber-500/40">
      <WindowChrome
        title={`~/payshield/${feature}/limit`}
        tag="free_tier"
        tagTone="destructive"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
          // {message}
        </p>
        <Link
          href="/upgrade"
          onClick={() => trackEvent("upgrade_prompt_click", "conversion", feature)}
          className="glow-primary inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-semibold uppercase tracking-widest text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
        >
          $ upgrade_to_pro
          <span aria-hidden>→</span>
        </Link>
      </div>
    </TerminalCard>
  );
}
