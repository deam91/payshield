"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { startOfMonth, endOfMonth } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchExpenses } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Button } from "@/components/ui/button";
import { ExpenseTable } from "@/components/expenses/expense-table";
import { CategoryChart } from "@/components/expenses/category-chart";
import { PlusIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { formatCurrency } from "@/lib/utils";

export function ExpensesPageClient() {
  const supabase = createClient();

  const { data: expenses = [] } = useQuery({
    queryKey: queryKeys.expenses.list(),
    queryFn: () => fetchExpenses(supabase),
  });

  useRealtimeInvalidation(["expenses"]);

  const { monthlyExpenses, monthTotal } = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const monthlyExpenses = expenses.filter((e) => {
      const d = new Date(e.date);
      return d >= monthStart && d <= monthEnd;
    });
    const monthTotal = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);
    return { monthlyExpenses, monthTotal };
  }, [expenses]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            {expenses.length === 0
              ? "Track business expenses and deductions"
              : `${expenses.length} ${expenses.length === 1 ? "expense" : "expenses"} · ${formatCurrency(monthTotal)} this month`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<a href="/api/export?type=expenses" download />}
          >
            <ArrowDownTrayIcon className="size-3.5" data-icon="inline-start" />
            Export CSV
          </Button>
          <Button
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            render={<Link href="/expenses/new" />}
          >
            <PlusIcon className="size-4" data-icon="inline-start" />
            Log Expense
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ExpenseTable expenses={expenses} />
        </div>
        <div>
          <CategoryChart expenses={monthlyExpenses} />
        </div>
      </div>
    </div>
  );
}
