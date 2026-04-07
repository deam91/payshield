"use client";

import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";
import type { ProfileDetails } from "@/types";

interface AvailabilityBadgeProps {
  status: ProfileDetails["availability_status"];
  availableUntil?: string | null;
  className?: string;
}

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

export function AvailabilityBadge({
  status,
  availableUntil,
  className,
}: AvailabilityBadgeProps) {
  if (status === "open") {
    return (
      <span className={cn(BASE, "border-tertiary/40 bg-tertiary/10 text-tertiary", className)}>
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-tertiary opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-tertiary" />
        </span>
        open_to_work
      </span>
    );
  }

  if (status === "booked") {
    return (
      <span
        className={cn(
          BASE,
          "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
          className
        )}
      >
        <span className="size-1.5 rounded-full bg-amber-500" />
        {availableUntil ? `booked_until_${formatDate(availableUntil)}` : "currently_booked"}
      </span>
    );
  }

  return (
    <span
      className={cn(BASE, "border-border/60 bg-background/40 text-muted-foreground", className)}
    >
      <span className="size-1.5 rounded-full bg-muted-foreground/50" />
      unavailable
    </span>
  );
}
