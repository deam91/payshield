import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types";

const categoryLabels: Record<string, string> = {
  software: "software",
  travel: "travel",
  equipment: "equipment",
  office: "office",
  marketing: "marketing",
  meals: "meals",
  other: "other",
};

const categoryTone: Record<ExpenseCategory, string> = {
  software: "border-primary/40 bg-primary/10 text-primary",
  travel: "border-secondary/40 bg-secondary/10 text-secondary",
  equipment: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  office: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  marketing: "border-pink-500/40 bg-pink-500/10 text-pink-400",
  meals: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  other: "border-border/60 bg-background/40 text-muted-foreground",
};

const pillBase =
  "inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest";

export function ExpenseTable({ expenses }: { expenses: Expense[] }) {
  if (expenses.length === 0) {
    return (
      <div className="py-10 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
        // no_expenses_logged · track business costs and maximize deductions
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
        // date · description · category · amount · billable · receipt
      </p>
      <div className="-mx-1 overflow-x-auto px-1">
        <div className="flex min-w-[640px] flex-col gap-1.5">
          {expenses.map((expense, i) => {
            const rowIndex = String(i + 1).padStart(2, "0");
            const tone =
              categoryTone[expense.category as ExpenseCategory] ??
              categoryTone.other;
            return (
              <div
                key={expense.id}
                className="flex items-center gap-3 rounded-md border border-border/60 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-colors hover:border-border hover:bg-background/50"
              >
                <span className="shrink-0 text-primary/60">[#{rowIndex}]</span>
                <span className="shrink-0 text-muted-foreground/80">
                  {formatDate(expense.date)}
                </span>
                <span className="min-w-0 flex-1 truncate normal-case tracking-normal text-foreground/90">
                  {expense.description}
                </span>
                <span className={cn(pillBase, tone)}>
                  {categoryLabels[expense.category] ?? expense.category}
                </span>
                <span className="w-20 shrink-0 text-right tabular-nums text-primary/80">
                  {formatCurrency(expense.amount, expense.currency)}
                </span>
                <span className="w-16 shrink-0 text-center">
                  {expense.is_billable ? (
                    <span
                      className={cn(
                        pillBase,
                        "border-tertiary/40 bg-tertiary/10 text-tertiary"
                      )}
                    >
                      billable
                    </span>
                  ) : (
                    <span className="text-muted-foreground/40">--</span>
                  )}
                </span>
                <span className="w-16 shrink-0 text-right">
                  {expense.receipt_url ? (
                    <a
                      href={expense.receipt_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary/80 hover:text-primary"
                    >
                      $ view →
                    </a>
                  ) : (
                    <span className="text-muted-foreground/40">--</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
