import { cn } from "@/lib/utils";
import type { ContractStatus } from "@/types";

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

const STATUS_TONE: Record<ContractStatus, string> = {
  draft: "border-border/60 bg-background/40 text-muted-foreground",
  sent: "border-primary/40 bg-primary/10 text-primary",
  signing_pending: "border-amber-400/40 bg-amber-400/10 text-amber-400",
  signed_by_client: "border-tertiary/30 bg-tertiary/5 text-tertiary/80",
  signed_by_both: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  active: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  completed: "border-border/40 bg-background/30 text-muted-foreground/70",
};

const STATUS_DOT: Record<ContractStatus, string> = {
  draft: "bg-muted-foreground/50",
  sent: "bg-primary",
  signing_pending: "bg-amber-400",
  signed_by_client: "bg-tertiary/70",
  signed_by_both: "bg-tertiary",
  active: "bg-tertiary",
  completed: "bg-muted-foreground/40",
};

interface ContractStatusBadgeProps {
  status: ContractStatus;
  className?: string;
}

export function ContractStatusBadge({ status, className }: ContractStatusBadgeProps) {
  const isLive = status === "signing_pending" || status === "active";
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
      {status}
    </span>
  );
}
