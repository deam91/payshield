"use client";

import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";
import type { ProfileDetails } from "@/types";

interface AvailabilityBadgeProps {
  status: ProfileDetails["availability_status"];
  availableUntil?: string | null;
  className?: string;
}

export function AvailabilityBadge({
  status,
  availableUntil,
  className,
}: AvailabilityBadgeProps) {
  if (status === "open") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
          "bg-tertiary/15 text-tertiary",
          className
        )}
      >
        <span className="size-1.5 rounded-full bg-tertiary" />
        Open to work
      </span>
    );
  }

  if (status === "booked") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
          "bg-amber-500/15 text-amber-600 dark:text-amber-400",
          className
        )}
      >
        <span className="size-1.5 rounded-full bg-amber-500" />
        {availableUntil
          ? `Booked until ${formatDate(availableUntil)}`
          : "Currently booked"}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        "bg-muted text-muted-foreground",
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-muted-foreground/50" />
      Not available
    </span>
  );
}
