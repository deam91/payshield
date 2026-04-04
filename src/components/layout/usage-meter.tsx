"use client";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { easing, duration } from "@/lib/motion";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchUsageCounts, fetchUserTier } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils";
import { BoltIcon } from "@heroicons/react/16/solid";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import Link from "next/link";
import { trackEvent } from "@/components/analytics/google-analytics";

const LIMITS = {
  invoices: { label: "Invoices", limit: 3 },
  contracts: { label: "Contracts", limit: 1 },
  expenses: { label: "Expenses", limit: 10 },
  projects: { label: "Projects", limit: 3 },
} as const;

type Resource = keyof typeof LIMITS;

function getBarColor(used: number, limit: number) {
  const ratio = used / limit;
  if (ratio >= 1) return "bg-destructive";
  if (ratio >= 0.8) return "bg-amber-500";
  return "bg-primary";
}

function ResourceRow({ resource, used }: { resource: Resource; used: number }) {
  const { label, limit } = LIMITS[resource];
  const ratio = Math.min(used / limit, 1);
  const atLimit = used >= limit;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span
          className={cn(
            "text-xs font-medium",
            atLimit ? "text-destructive" : "text-foreground"
          )}
        >
          {used} / {limit}
        </span>
      </div>
      <div className="h-1 rounded-full bg-muted">
        <div
          className={cn("h-1 rounded-full transition-all", getBarColor(used, limit))}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

export function UsageMeter() {
  const { prefersReduced } = useReducedMotion();
  const supabase = createClient();

  const { data: tier } = useQuery({
    queryKey: queryKeys.usage.tier(),
    queryFn: () => fetchUserTier(supabase),
  });

  const { data: counts } = useQuery({
    queryKey: queryKeys.usage.counts(),
    queryFn: () => fetchUsageCounts(supabase),
    enabled: !!tier,
  });

  if (!tier || !counts) return null;

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: duration.fast, ease: easing.smoothIn }
      }
      className="rounded-xl bg-accent/50 p-3 space-y-2.5"
    >
      {tier === "pro" ? (
        <>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
            This month
          </span>
          {(Object.keys(LIMITS) as Resource[]).map((resource) => (
            <div key={resource} className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {LIMITS[resource].label}
              </span>
              <span className="text-xs font-medium text-foreground">
                {counts[resource]}
              </span>
            </div>
          ))}
        </>
      ) : (
        <>
          {(Object.keys(LIMITS) as Resource[]).map((resource) => (
            <ResourceRow
              key={resource}
              resource={resource}
              used={counts[resource]}
            />
          ))}
          <Link
            href="/upgrade"
            onClick={() => trackEvent("upgrade_prompt_click", "conversion", "usage_meter")}
            className="flex items-center justify-center gap-1.5 w-full rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            <BoltIcon className="size-3.5" />
            Upgrade to Pro
          </Link>
        </>
      )}
    </motion.div>
  );
}
