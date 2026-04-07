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
import { trackEvent } from "@/components/analytics/track";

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
      <div className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest">
        <span className="text-muted-foreground/70">
          <span className="text-primary/50">›</span> {label.toLowerCase()}
        </span>
        <span className={cn("font-semibold", atLimit ? "text-destructive" : "text-foreground")}>
          {used}/{limit}
        </span>
      </div>
      <div className="h-[3px] overflow-hidden rounded-full bg-background/60">
        <div
          className={cn("h-full transition-all", getBarColor(used, limit))}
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
      className="overflow-hidden rounded-md border border-border/60 bg-background/30 backdrop-blur-sm"
    >
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 border-b border-border/50 bg-background/40 px-2.5 py-1.5">
        <div className="flex gap-1">
          <span className="size-1.5 rounded-full bg-destructive/50" />
          <span className="size-1.5 rounded-full bg-primary/40" />
          <span className="size-1.5 rounded-full bg-tertiary/50" />
        </div>
        <div className="ml-1 font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-muted-foreground">
          usage.this_month
        </div>
        {tier !== "pro" && (
          <span className="ml-auto rounded-sm border border-border/60 bg-background/60 px-1 py-[1px] font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-muted-foreground">
            free
          </span>
        )}
      </div>

      <div className="space-y-2 p-2.5">
        {tier === "pro" ? (
          (Object.keys(LIMITS) as Resource[]).map((resource) => (
            <div
              key={resource}
              className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest"
            >
              <span className="text-muted-foreground/70">
                <span className="text-primary/50">›</span>{" "}
                {LIMITS[resource].label.toLowerCase()}
              </span>
              <span className="font-semibold text-foreground">{counts[resource]}</span>
            </div>
          ))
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
              className="group mt-1 flex w-full items-center justify-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-2 py-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] font-semibold uppercase tracking-widest text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
            >
              <BoltIcon className="size-3" />
              $ upgrade_to_pro
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Link>
          </>
        )}
      </div>
    </motion.div>
  );
}
