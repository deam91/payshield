import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { startOfMonth, endOfMonth } from "date-fns";
import { Button } from "@/components/ui/button";
import { ExpenseTable } from "@/components/expenses/expense-table";
import { CategoryChart } from "@/components/expenses/category-chart";
import { PlusIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { formatCurrency } from "@/lib/utils";
import type { Expense } from "@/types";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function ExpensesPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  const expenses = (data ?? []) as Expense[];

  // Monthly expenses for chart
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const monthlyExpenses = expenses.filter((e) => {
    const d = new Date(e.date);
    return d >= monthStart && d <= monthEnd;
  });

  const monthTotal = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <RealtimeRefresher tables={["expenses"]} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            {expenses.length} {expenses.length === 1 ? "expense" : "expenses"}{" "}
            &middot; {formatCurrency(monthTotal)} this month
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
            className="bg-primary-container hover:bg-primary-container/90"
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
