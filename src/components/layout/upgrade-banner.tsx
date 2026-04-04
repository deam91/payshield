"use client";

import Link from "next/link";
import { BoltIcon } from "@heroicons/react/24/outline";
import { trackEvent } from "@/components/analytics/google-analytics";

interface UpgradeBannerProps {
  /** e.g. "You've used 3 of 3 invoices this month" */
  message: string;
  /** Feature name for GA tracking */
  feature: string;
}

export function UpgradeBanner({ message, feature }: UpgradeBannerProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
      <p className="text-sm text-foreground">{message}</p>
      <Link
        href="/upgrade"
        onClick={() => trackEvent("upgrade_prompt_click", "conversion", feature)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
      >
        <BoltIcon className="size-3.5" />
        Upgrade to Pro
      </Link>
    </div>
  );
}
