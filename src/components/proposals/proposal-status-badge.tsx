import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ProposalStatus } from "@/types";

const statusStyles: Record<ProposalStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-primary/20 text-primary",
  viewed: "bg-amber-500/20 text-amber-400",
  accepted: "bg-tertiary/20 text-tertiary",
  declined: "bg-destructive/10 text-destructive",
  expired: "bg-muted text-muted-foreground",
};

const statusLabels: Record<ProposalStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  viewed: "Viewed",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};

interface ProposalStatusBadgeProps {
  status: ProposalStatus;
  className?: string;
}

export function ProposalStatusBadge({
  status,
  className,
}: ProposalStatusBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(statusStyles[status], "border-0", className)}
    >
      {statusLabels[status]}
    </Badge>
  );
}
