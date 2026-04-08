"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { startOfMonth, endOfMonth } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchExpenses } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { ExpenseTable } from "@/components/expenses/expense-table";
import { CategoryChart } from "@/components/expenses/category-chart";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { formatCurrency } from "@/lib/utils";

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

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

  const hasChart = monthlyExpenses.length > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          //{" "}
          {expenses.length === 0
            ? "no entries · log your first expense"
            : `${expenses.length} ${
                expenses.length === 1 ? "expense" : "expenses"
              } · ${formatCurrency(monthTotal)} this month`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/export?type=expenses"
            download
            className={ghostBtnClass}
          >
            $ export_csv
            <span aria-hidden>↓</span>
          </a>
          <Link href="/expenses/new" className={primaryBtnClass}>
            $ log_expense
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        </div>
      </div>

      {/* Bento */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TerminalCard>
            <WindowChrome
              title="~/payshield/expenses/ledger"
              tag={
                expenses.length > 0
                  ? `${expenses.length} ${expenses.length === 1 ? "entry" : "entries"}`
                  : "empty"
              }
              tagTone={expenses.length > 0 ? "primary" : "muted"}
            />
            <div className="p-5">
              <ExpenseTable expenses={expenses} />
            </div>
          </TerminalCard>
        </div>
        <div>
          <TerminalCard>
            <WindowChrome
              title="~/payshield/expenses/breakdown"
              tag={hasChart ? "chart" : "empty"}
              tagTone={hasChart ? "tertiary" : "muted"}
            />
            <div className="p-5">
              <CategoryChart expenses={monthlyExpenses} />
            </div>
          </TerminalCard>
        </div>
      </div>
    </div>
  );
}
