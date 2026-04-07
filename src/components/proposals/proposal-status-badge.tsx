import { cn } from "@/lib/utils";
import type { ProposalStatus } from "@/types";

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

const STATUS_TONE: Record<ProposalStatus, string> = {
  draft: "border-border/60 bg-background/40 text-muted-foreground",
  sent: "border-primary/40 bg-primary/10 text-primary",
  viewed: "border-amber-400/40 bg-amber-400/10 text-amber-400",
  accepted: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  declined: "border-destructive/40 bg-destructive/10 text-destructive",
  expired: "border-border/40 bg-background/30 text-muted-foreground/60 line-through",
};

const STATUS_DOT: Record<ProposalStatus, string> = {
  draft: "bg-muted-foreground/50",
  sent: "bg-primary",
  viewed: "bg-amber-400",
  accepted: "bg-tertiary",
  declined: "bg-destructive",
  expired: "bg-muted-foreground/40",
};

interface ProposalStatusBadgeProps {
  status: ProposalStatus;
  className?: string;
}

export function ProposalStatusBadge({ status, className }: ProposalStatusBadgeProps) {
  const isLive = status === "sent" || status === "viewed";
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
