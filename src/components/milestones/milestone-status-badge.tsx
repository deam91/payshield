import { Badge } from "@/components/ui/badge";
import type { MilestoneStatus } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<MilestoneStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  delivered: "Delivered",
  under_review: "Under Review",
  approved: "Approved",
  revision_requested: "Revision Requested",
};

const STATUS_CLASSES: Record<MilestoneStatus, string> = {
  not_started: "bg-muted text-muted-foreground border-transparent",
  in_progress: "bg-primary/10 text-primary border-transparent",
  delivered: "bg-amber-500/10 text-amber-600 border-transparent dark:text-amber-400",
  under_review: "bg-amber-500/10 text-amber-600 border-transparent dark:text-amber-400",
  approved: "bg-[color-mix(in_srgb,var(--tertiary)_12%,transparent)] text-[var(--tertiary)] border-transparent",
  revision_requested: "bg-destructive/10 text-destructive border-transparent",
};

interface MilestoneStatusBadgeProps {
  status: MilestoneStatus;
  className?: string;
}

export function MilestoneStatusBadge({ status, className }: MilestoneStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(STATUS_CLASSES[status], className)}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}
