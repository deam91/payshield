"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types";

const categoryLabels: Record<ExpenseCategory, string> = {
  software: "Software",
  travel: "Travel",
  equipment: "Equipment",
  office: "Office",
  marketing: "Marketing",
  meals: "Meals",
  other: "Other",
};

const categoryColors: Record<ExpenseCategory, string> = {
  software: "bg-blue-500",
  travel: "bg-purple-500",
  equipment: "bg-orange-500",
  office: "bg-green-500",
  marketing: "bg-pink-500",
  meals: "bg-yellow-500",
  other: "bg-gray-400",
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
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Expenses by Category</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sorted.map(([category, amount]) => {
            const pct = maxAmount > 0 ? (amount / maxAmount) * 100 : 0;
            return (
              <div key={category} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span>{categoryLabels[category]}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatCurrency(amount)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all ${categoryColors[category]}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
