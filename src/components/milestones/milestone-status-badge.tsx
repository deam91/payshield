import { cn } from "@/lib/utils";
import type { MilestoneStatus } from "@/types";

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

const STATUS_TONE: Record<MilestoneStatus, string> = {
  not_started: "border-border/60 bg-background/40 text-muted-foreground",
  in_progress: "border-primary/40 bg-primary/10 text-primary",
  delivered: "border-amber-400/40 bg-amber-400/10 text-amber-400",
  under_review: "border-amber-400/40 bg-amber-400/10 text-amber-400",
  approved: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  revision_requested: "border-destructive/40 bg-destructive/10 text-destructive",
};

const STATUS_DOT: Record<MilestoneStatus, string> = {
  not_started: "bg-muted-foreground/50",
  in_progress: "bg-primary",
  delivered: "bg-amber-400",
  under_review: "bg-amber-400",
  approved: "bg-tertiary",
  revision_requested: "bg-destructive",
};

const STATUS_LABELS: Record<MilestoneStatus, string> = {
  not_started: "not_started",
  in_progress: "in_progress",
  delivered: "delivered",
  under_review: "under_review",
  approved: "approved",
  revision_requested: "revision_requested",
};

interface MilestoneStatusBadgeProps {
  status: MilestoneStatus;
  className?: string;
}

export function MilestoneStatusBadge({ status, className }: MilestoneStatusBadgeProps) {
  const isLive = status === "in_progress" || status === "under_review";
  return (
    <span className={cn(BASE, STATUS_TONE[status], className)}>
      <span className="relative flex size-1.5">
        {isLive && (
          <span
            className={cn(
              "absolute inline-flex size-full animate-ping rounded-full opacity-60",
              STATUS_DOT[status]
            )}
          />
        )}
        <span className={cn("relative inline-flex size-1.5 rounded-full", STATUS_DOT[status])} />
      </span>
      {STATUS_LABELS[status]}
    </span>
  );
}
