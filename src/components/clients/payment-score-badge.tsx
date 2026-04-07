import { cn } from "@/lib/utils";
import type { ScoreLabel } from "@/lib/payment-scores";

const SCORE_CONFIG: Record<
  ScoreLabel,
  { label: string; tone: string; dot: string; description: string; live: boolean }
> = {
  excellent: {
    label: "excellent",
    tone: "border-tertiary/40 bg-tertiary/10 text-tertiary",
    dot: "bg-tertiary",
    description: "Pays on time consistently",
    live: true,
  },
  good: {
    label: "good",
    tone: "border-primary/40 bg-primary/10 text-primary",
    dot: "bg-primary",
    description: "Usually pays on time",
    live: false,
  },
  fair: {
    label: "fair",
    tone: "border-amber-400/40 bg-amber-400/10 text-amber-500",
    dot: "bg-amber-400",
    description: "Sometimes pays late",
    live: false,
  },
  poor: {
    label: "poor",
    tone: "border-destructive/40 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
    description: "Frequently late or unpaid",
    live: true,
  },
  no_data: {
    label: "no_data",
    tone: "border-border/60 bg-background/40 text-muted-foreground",
    dot: "bg-muted-foreground/50",
    description: "Not enough invoice history",
    live: false,
  },
};

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border font-[family-name:var(--font-tech-mono)] uppercase tracking-widest";

interface PaymentScoreBadgeProps {
  score: ScoreLabel;
  size?: "sm" | "md";
  className?: string;
}

export function PaymentScoreBadge({ score, size = "sm", className }: PaymentScoreBadgeProps) {
  const config = SCORE_CONFIG[score];
  return (
    <span
      className={cn(
        BASE,
        config.tone,
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
        className
      )}
      title={config.description}
    >
      <span className="relative flex size-1.5">
        {config.live && (
          <span
            className={cn(
              "absolute inline-flex size-full animate-ping rounded-full opacity-60",
              config.dot
            )}
          />
        )}
        <span className={cn("relative inline-flex size-1.5 rounded-full", config.dot)} />
      </span>
      {config.label}
    </span>
  );
}

export { SCORE_CONFIG };
