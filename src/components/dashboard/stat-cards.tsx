"use client";

import { formatCurrency } from "@/lib/utils";
import { StaggerList, StaggerItem, CountUp } from "@/components/ui/motion";

interface StatCardsProps {
  outstanding: number;
  overdue: number;
  overdueCount?: number;
  paidThisMonth: number;
  paidTarget?: number;
  hoursThisWeek: number;
  billableHours?: number;
  currency?: string;
}

const stats = [
  {
    key: "outstanding" as const,
    index: "01",
    label: "outstanding",
    valueColor: "text-primary",
    accentBorder: "border-primary/40",
    accentGlow: "before:bg-primary",
    showPing: false,
  },
  {
    key: "overdue" as const,
    index: "02",
    label: "overdue",
    valueColor: "text-destructive",
    accentBorder: "border-destructive/50",
    accentGlow: "before:bg-destructive",
    showPing: true,
  },
  {
    key: "paidThisMonth" as const,
    index: "03",
    label: "paid_this_month",
    valueColor: "text-tertiary",
    accentBorder: "border-tertiary/40",
    accentGlow: "before:bg-tertiary",
    showPing: false,
  },
  {
    key: "hoursThisWeek" as const,
    index: "04",
    label: "hours_this_week",
    valueColor: "text-foreground",
    accentBorder: "border-border/60",
    accentGlow: "before:bg-muted-foreground",
    showPing: false,
  },
] as const;

export function StatCards({
  outstanding,
  overdue,
  overdueCount = 0,
  paidThisMonth,
  paidTarget = 10000,
  hoursThisWeek,
  billableHours,
  currency = "USD",
}: StatCardsProps) {
  const values = { outstanding, overdue, paidThisMonth, hoursThisWeek };

  function getSubtext(key: string): string | null {
    switch (key) {
      case "outstanding":
        return "// +12% from last month";
      case "overdue":
        return overdueCount > 0
          ? `// ${overdueCount} invoice${overdueCount === 1 ? "" : "s"} require attention`
          : "// all clear";
      case "paidThisMonth":
        return `// target: ${formatCurrency(paidTarget, currency)}`;
      case "hoursThisWeek":
        return billableHours != null
          ? `// billable: ${billableHours.toFixed(1)}h`
          : "// this week";
      default:
        return null;
    }
  }

  return (
    <StaggerList className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const value = values[stat.key];
        const subtext = getSubtext(stat.key);
        const isOverduePinging = stat.showPing && overdue > 0;

        return (
          <StaggerItem key={stat.key}>
            <div
              className={`relative overflow-hidden rounded-xl border ${stat.accentBorder} bg-surface-low/70 backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                isOverduePinging ? "glow-destructive" : "glow-primary"
              } before:absolute before:inset-x-0 before:top-0 before:h-[2px] ${stat.accentGlow}`}
            >
              {/* Window chrome */}
              <div className="flex items-center gap-2 border-b border-border/50 bg-background/40 px-3 py-2">
                <div className="flex gap-1">
                  <span className="size-1.5 rounded-full bg-destructive/50" />
                  <span className="size-1.5 rounded-full bg-primary/40" />
                  <span className="size-1.5 rounded-full bg-tertiary/50" />
                </div>
                <div className="flex flex-1 items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                  <span className="text-primary/60">{stat.index}</span>
                  <span className="opacity-30">/</span>
                  <span className="text-foreground/80">{stat.label}</span>
                </div>
                {isOverduePinging && (
                  <div className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-destructive" />
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="p-5">
                <div className="flex items-baseline gap-2">
                  <span className="font-[family-name:var(--font-tech-mono)] text-lg text-primary/60">›</span>
                  <p
                    className={`font-[family-name:var(--font-tech-mono)] text-[clamp(1.5rem,2vw,1.875rem)] font-semibold tracking-tight ${stat.valueColor}`}
                  >
                    <CountUp
                      to={value}
                      duration={0.5}
                      format={
                        stat.key === "hoursThisWeek"
                          ? (v: number) => `${v.toFixed(1)}h`
                          : (v: number) => formatCurrency(v, currency)
                      }
                    />
                  </p>
                </div>
                {subtext && (
                  <p
                    className={`mt-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest ${
                      stat.key === "overdue" && overdueCount > 0
                        ? "text-destructive/80"
                        : "text-muted-foreground/70"
                    }`}
                  >
                    {subtext}
                  </p>
                )}
              </div>
            </div>
          </StaggerItem>
        );
      })}
    </StaggerList>
  );
}
