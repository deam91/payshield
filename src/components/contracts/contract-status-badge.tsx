import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ContractStatus } from "@/types";

const statusStyles: Record<ContractStatus, string> = {
  draft: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  signing_pending:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  signed_by_client:
    "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  signed_by_both:
    "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300",
  active: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  completed: "bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300",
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
