import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ContractStatus } from "@/types";

const statusStyles: Record<ContractStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-primary/20 text-primary",
  signing_pending: "bg-amber-500/20 text-amber-400",
  signed_by_client: "bg-secondary/20 text-secondary",
  signed_by_both: "bg-primary/20 text-primary",
  active: "bg-tertiary/20 text-tertiary",
  completed: "bg-muted text-muted-foreground",
};

const statusLabels: Record<ContractStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  signing_pending: "Signing Pending",
  signed_by_client: "Signed by Client",
  signed_by_both: "Signed by Both",
  active: "Active",
  completed: "Completed",
};

interface ContractStatusBadgeProps {
  status: ContractStatus;
  className?: string;
}

export function ContractStatusBadge({
  status,
  className,
}: ContractStatusBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(statusStyles[status], "border-0", className)}
    >
      {statusLabels[status]}
    </Badge>
  );
}
