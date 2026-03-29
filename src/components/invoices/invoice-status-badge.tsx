import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/types";

const statusStyles: Record<InvoiceStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-primary/20 text-primary",
  viewed: "bg-secondary/20 text-secondary",
  overdue: "bg-destructive/20 text-destructive",
  paid: "bg-tertiary/20 text-tertiary",
  cancelled: "bg-muted text-muted-foreground/60",
};

interface InvoiceStatusBadgeProps {
  status: InvoiceStatus;
  className?: string;
}

export function InvoiceStatusBadge({ status, className }: InvoiceStatusBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(statusStyles[status], "capitalize border-0", className)}
    >
      {status}
    </Badge>
  );
}
