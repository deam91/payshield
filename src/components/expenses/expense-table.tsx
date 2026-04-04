import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowTopRightOnSquareIcon, BanknotesIcon } from "@heroicons/react/24/outline";
import type { Expense } from "@/types";

const categoryLabels: Record<string, string> = {
  software: "Software",
  travel: "Travel",
  equipment: "Equipment",
  office: "Office",
  marketing: "Marketing",
  meals: "Meals",
  other: "Other",
};

export function ExpenseTable({ expenses }: { expenses: Expense[] }) {
  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
        <BanknotesIcon className="size-10 text-muted-foreground/40 mb-3" />
        <p className="text-sm font-medium mb-1">No expenses yet</p>
        <p className="text-sm text-muted-foreground">
          Log expenses to track business costs and maximize deductions.
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Billable</TableHead>
          <TableHead>Receipt</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenses.map((expense) => (
          <TableRow key={expense.id}>
            <TableCell>{formatDate(expense.date)}</TableCell>
            <TableCell className="max-w-[300px] truncate">
              {expense.description}
            </TableCell>
            <TableCell>
              <Badge variant="secondary">
                {categoryLabels[expense.category] ?? expense.category}
              </Badge>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatCurrency(expense.amount, expense.currency)}
            </TableCell>
            <TableCell>
              {expense.is_billable ? (
                <Badge variant="outline">Billable</Badge>
              ) : (
                <span className="text-muted-foreground">--</span>
              )}
            </TableCell>
            <TableCell>
              {expense.receipt_url ? (
                <a
                  href={expense.receipt_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  View <ArrowTopRightOnSquareIcon className="size-3" />
                </a>
              ) : (
                <span className="text-muted-foreground">--</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
