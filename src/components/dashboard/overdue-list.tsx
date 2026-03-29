import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, daysOverdue } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import type { Invoice, ReminderStage } from "@/types";

interface OverdueInvoice extends Invoice {
  reminder_stage?: ReminderStage | null;
}

interface OverdueListProps {
  invoices: OverdueInvoice[];
}

const stageLabels: Record<ReminderStage, string> = {
  reminder_friendly: "Friendly",
  reminder_firm: "Firm",
  reminder_final: "Final",
};

export function OverdueList({ invoices }: OverdueListProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-red-500" />
          Overdue Invoices
        </CardTitle>
        <Link
          href="/invoices?status=overdue"
          className="text-sm font-medium text-[#4C6FFF] hover:underline"
        >
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {invoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No overdue invoices. You&apos;re all caught up!
          </p>
        ) : (
          <div className="space-y-3">
            {invoices.slice(0, 5).map((invoice) => {
              const days = daysOverdue(invoice.due_date);
              return (
                <div
                  key={invoice.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="font-medium text-[#4C6FFF] hover:underline"
                      >
                        {invoice.invoice_number}
                      </Link>
                      {invoice.reminder_stage && (
                        <Badge
                          variant="secondary"
                          className="border-0 bg-red-50 text-red-700 text-[10px]"
                        >
                          {stageLabels[invoice.reminder_stage]}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {invoice.client?.name ?? "No client"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      {formatCurrency(invoice.amount, invoice.currency)}
                    </p>
                    <p className="text-xs text-red-600">
                      {days} {days === 1 ? "day" : "days"} overdue
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
