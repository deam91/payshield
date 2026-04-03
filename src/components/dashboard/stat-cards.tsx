"use client";

import { formatCurrency } from "@/lib/utils";
import {
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
} from "@heroicons/react/24/outline";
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
    label: "Outstanding",
    icon: CurrencyDollarIcon,
    accent: "border-primary",
    valueColor: "text-primary",
    showPing: false,
  },
  {
    key: "overdue" as const,
    label: "Overdue",
    icon: ExclamationTriangleIcon,
    accent: "border-destructive",
    valueColor: "text-destructive",
    showPing: true,
  },
  {
    key: "paidThisMonth" as const,
    label: "Paid This Month",
    icon: CheckCircleIcon,
    accent: "border-tertiary",
    valueColor: "text-tertiary",
    showPing: false,
  },
  {
    key: "hoursThisWeek" as const,
    label: "Hours This Week",
    icon: ClockIcon,
    accent: "border-outline",
    valueColor: "text-foreground",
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

  function getSubtext(key: string) {
    switch (key) {
      case "outstanding":
        return (
          <span className="flex items-center gap-1">
            <ArrowTrendingUpIcon className="size-3" /> 12% from last month
          </span>
        );
      case "overdue":
        return overdueCount > 0
          ? `${overdueCount} invoice${overdueCount === 1 ? "" : "s"} require attention`
          : null;
      case "paidThisMonth":
        return `Target: ${formatCurrency(paidTarget, currency)}`;
      case "hoursThisWeek":
        return billableHours != null ? `Billable: ${billableHours.toFixed(1)}h` : null;
      default:
        return null;
    }
  }

  return (
    <StaggerList className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const value = values[stat.key];
        const subtext = getSubtext(stat.key);

        return (
          <StaggerItem key={stat.key}>
            <div
              className={`bg-card p-6 rounded-xl border border-l-4 ${stat.accent} hover:-translate-y-0.5 hover:shadow-lg`}
              style={{ transition: "transform 0.2s ease, box-shadow 0.2s ease" }}
            >
              <div className="flex justify-between items-start mb-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                  {stat.label}
                </p>
                {stat.showPing && overdue > 0 ? (
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive" />
                  </div>
                ) : (
                  <Icon className={`size-5 ${stat.valueColor}`} />
                )}
              </div>
              <p className={`text-3xl font-bold tracking-tight ${stat.valueColor}`}>
                <CountUp
                  to={value}
                  duration={0.5}
                  format={stat.key === "hoursThisWeek" ? (v: number) => `${v.toFixed(1)}h` : (v: number) => formatCurrency(v, currency)}
                />
              </p>
              {subtext && (
                <p className={`text-[10px] mt-2 ${stat.key === "overdue" ? "text-destructive/80 font-medium" : "text-muted-foreground"}`}>
                  {subtext}
                </p>
              )}
            </div>
          </StaggerItem>
        );
      })}
    </StaggerList>
  );
}
