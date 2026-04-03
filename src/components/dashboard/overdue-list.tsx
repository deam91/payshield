"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";
import { SendReminderButton } from "@/components/dashboard/send-reminder-button";
import { listItem, staggerContainer, noMotion, noMotionContainer } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Invoice, ReminderStage } from "@/types";

interface OverdueInvoice extends Invoice {
  reminder_stage?: ReminderStage | null;
  next_stage?: ReminderStage | null;
  next_stage_scheduled?: string | null;
}

const stageNames: Record<ReminderStage, string> = {
  reminder_friendly: "Friendly Reminder",
  reminder_firm: "Firm Follow-up",
  reminder_final: "Final Notice",
  late_fee_warning: "Late Fee Warning",
  demand_letter: "Demand Letter",
};

interface OverdueListProps {
  invoices: OverdueInvoice[];
}

const stageStyles: Record<
  ReminderStage,
  { label: string; className: string }
> = {
  reminder_friendly: {
    label: "Stage 1",
    className: "bg-primary/20 text-primary",
  },
  reminder_firm: {
    label: "Stage 2",
    className: "bg-amber-500/20 text-amber-500",
  },
  reminder_final: {
    label: "Stage 3",
    className: "bg-destructive/20 text-destructive",
  },
  late_fee_warning: {
    label: "Late Fee",
    className: "bg-orange-500/20 text-orange-500",
  },
  demand_letter: {
    label: "Demand",
    className: "bg-red-600/20 text-red-500",
  },
};

export function OverdueList({ invoices }: OverdueListProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">
          Overdue Invoices
        </h2>
        <Link
          href="/invoices?status=overdue"
          className="text-xs text-primary font-medium hover:underline"
        >
          View All
        </Link>
      </div>

      <div className="bg-surface-low rounded-xl border overflow-hidden shadow-2xl">
        {invoices.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            No overdue invoices. You&apos;re all caught up!
          </p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-high text-muted-foreground text-[10px] uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 font-semibold">Client</th>
                <th className="px-6 py-4 font-semibold">Invoice #</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
                <th className="px-6 py-4 font-semibold">Days Overdue</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Action</th>
              </tr>
            </thead>
            <motion.tbody
              className="divide-y divide-white/5"
              initial="hidden"
              animate="visible"
              variants={prefersReduced ? noMotionContainer : staggerContainer}
            >
              {invoices.slice(0, 5).map((invoice) => {
                const days = daysOverdue(invoice.due_date);
                const stage = invoice.reminder_stage
                  ? stageStyles[invoice.reminder_stage]
                  : null;

                return (
                  <motion.tr
                    key={invoice.id}
                    className="hover:bg-white/5 transition-colors"
                    variants={prefersReduced ? noMotion : listItem}
                  >
                    <td className="px-6 py-4 font-medium text-foreground">
                      {invoice.client?.name ?? "No client"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {invoice.invoice_number}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-right font-mono">
                      {formatCurrency(invoice.amount, invoice.currency)}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {days} {days === 1 ? "day" : "days"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {stage && (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase ${stage.className}`}
                          >
                            {stage.label}
                          </span>
                        )}
                        {invoice.next_stage && (
                          <div className="text-[10px] text-muted-foreground">
                            Next: {stageNames[invoice.next_stage]}
                            {invoice.next_stage_scheduled && (
                              <> — {formatDate(invoice.next_stage_scheduled)}</>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <SendReminderButton invoiceId={invoice.id} />
                    </td>
                  </motion.tr>
                );
              })}
            </motion.tbody>
          </table>
        )}
      </div>
    </div>
  );
}
