"use client";

import { formatCurrency } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types";

const categoryLabels: Record<ExpenseCategory, string> = {
  software: "software",
  travel: "travel",
  equipment: "equipment",
  office: "office",
  marketing: "marketing",
  meals: "meals",
  other: "other",
};

const categoryFill: Record<ExpenseCategory, string> = {
  software: "bg-primary",
  travel: "bg-secondary",
  equipment: "bg-amber-500",
  office: "bg-tertiary",
  marketing: "bg-pink-500",
  meals: "bg-amber-400",
  other: "bg-muted-foreground/60",
};

export function CategoryChart({ expenses }: { expenses: Expense[] }) {
  // Aggregate by category
  const totals = new Map<ExpenseCategory, number>();
  for (const exp of expenses) {
    totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.amount);
  }

  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const maxAmount = sorted[0]?.[1] ?? 0;

  if (sorted.length === 0) {
    return (
      <p className="py-6 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
        // no_categories
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 font-[family-name:var(--font-tech-mono)]">
      <p className="text-[9px] uppercase tracking-widest text-muted-foreground/60">
        // monthly_breakdown
      </p>
      <div className="flex flex-col gap-2.5">
        {sorted.map(([category, amount], i) => {
          const pct = maxAmount > 0 ? (amount / maxAmount) * 100 : 0;
          const rowIndex = String(i + 1).padStart(2, "0");
          return (
            <div key={category} className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest">
                <span className="text-primary/60">[#{rowIndex}]</span>
                <span className="text-foreground/90">
                  {categoryLabels[category]}
                </span>
                <span className="ml-auto tabular-nums text-primary/70">
                  {formatCurrency(amount)}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full border border-border/40 bg-background/60">
                <div
                  className={`h-full rounded-full transition-all ${categoryFill[category]}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
