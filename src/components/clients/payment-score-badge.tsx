import { cn } from "@/lib/utils";
import type { ScoreLabel } from "@/lib/payment-scores";

const SCORE_CONFIG: Record<ScoreLabel, { label: string; className: string; description: string }> = {
  excellent: { label: "Excellent", className: "bg-emerald-500/20 text-emerald-400", description: "Pays on time consistently" },
  good: { label: "Good", className: "bg-blue-500/20 text-blue-400", description: "Usually pays on time" },
  fair: { label: "Fair", className: "bg-amber-500/20 text-amber-400", description: "Sometimes pays late" },
  poor: { label: "Poor", className: "bg-red-500/20 text-red-400", description: "Frequently late or unpaid" },
  no_data: { label: "No Data", className: "bg-muted text-muted-foreground", description: "Not enough invoice history" },
};

interface PaymentScoreBadgeProps {
  score: ScoreLabel;
  size?: "sm" | "md";
}

export function PaymentScoreBadge({ score, size = "sm" }: PaymentScoreBadgeProps) {
  const config = SCORE_CONFIG[score];
  return (
    <span
      className={cn("inline-flex items-center rounded-full font-medium", size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs", config.className)}
      title={config.description}
    >
      {config.label}
    </span>
  );
}

export { SCORE_CONFIG };
