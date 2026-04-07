import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/types";

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

const STATUS_TONE: Record<InvoiceStatus, string> = {
  draft: "border-border/60 bg-background/40 text-muted-foreground",
  sent: "border-primary/40 bg-primary/10 text-primary",
  viewed: "border-primary/30 bg-primary/5 text-primary/80",
  overdue: "border-destructive/40 bg-destructive/10 text-destructive",
  paid: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  cancelled: "border-border/40 bg-background/30 text-muted-foreground/60 line-through",
};

const STATUS_DOT: Record<InvoiceStatus, string> = {
  draft: "bg-muted-foreground/50",
  sent: "bg-primary",
  viewed: "bg-primary/70",
  overdue: "bg-destructive",
  paid: "bg-tertiary",
  cancelled: "bg-muted-foreground/40",
};

interface InvoiceStatusBadgeProps {
  status: InvoiceStatus;
  className?: string;
}

export function InvoiceStatusBadge({ status, className }: InvoiceStatusBadgeProps) {
  const isLive = status === "paid" || status === "overdue";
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
