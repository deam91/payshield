"use client";

import { SendReminderButton } from "@/components/dashboard/send-reminder-button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { listItem, noMotion, noMotionContainer, staggerContainer } from "@/lib/motion";
import { daysOverdue, formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, ReminderStage } from "@/types";
import { motion } from "framer-motion";
import Link from "next/link";

interface OverdueInvoice extends Invoice {
  reminder_stage?: ReminderStage | null;
  next_stage?: ReminderStage | null;
  next_stage_scheduled?: string | null;
}

const stageNames: Record<ReminderStage, string> = {
  reminder_friendly: "friendly",
  reminder_firm: "firm",
  reminder_final: "final",
  late_fee_warning: "late_fee",
  demand_letter: "demand",
};

interface OverdueListProps {
  invoices: OverdueInvoice[];
}

const stageStyles: Record<
  ReminderStage,
  { label: string; className: string }
> = {
  reminder_friendly: {
    label: "stage_1",
    className: "border-primary/40 bg-primary/10 text-primary",
  },
  reminder_firm: {
    label: "stage_2",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-500",
  },
  reminder_final: {
    label: "stage_3",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  late_fee_warning: {
    label: "late_fee",
    className: "border-orange-500/40 bg-orange-500/10 text-orange-500",
  },
  demand_letter: {
    label: "demand",
    className: "border-red-500/50 bg-red-500/10 text-red-500",
  },
};

export function OverdueList({ invoices }: OverdueListProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            <span className="text-primary/60">//02</span>
            <span className="opacity-30">/</span>
            <span className="text-foreground/80">overdue.list</span>
          </div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            Overdue <span className="text-primary">invoices</span>
          </h2>
        </div>
        <Link
          href="/invoices?status=overdue"
          className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary transition-colors hover:underline"
        >
          view all →
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/60" />
            <span className="size-2.5 rounded-full bg-primary/40" />
            <span className="size-2.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
            ~/payshield/invoices/overdue
          </div>
          <div className="ml-auto flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
            </span>
            live
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="p-8 text-center font-[family-name:var(--font-tech-mono)] text-[12px] text-muted-foreground">
            <span className="text-tertiary/70">$</span> no_overdue_invoices
            <span className="mt-2 block text-[10px] text-muted-foreground/60">
              // you&apos;re all caught up
            </span>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-background/40 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">client</th>
                <th className="px-5 py-3 font-semibold">invoice_#</th>
                <th className="px-5 py-3 font-semibold text-right">amount</th>
                <th className="px-5 py-3 font-semibold">days_overdue</th>
                <th className="px-5 py-3 font-semibold">status</th>
                <th className="px-5 py-3 font-semibold">action</th>
              </tr>
            </thead>
            <motion.tbody
              className="divide-y divide-border/40"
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
                    className="transition-colors hover:bg-background/40"
                    variants={prefersReduced ? noMotion : listItem}
                  >
                    <td className="px-5 py-4 font-medium text-foreground">
                      {invoice.client?.name ?? "No client"}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="font-[family-name:var(--font-tech-mono)] text-[12px] text-primary transition-colors hover:underline"
                      >
                        {invoice.invoice_number}
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-right font-[family-name:var(--font-tech-mono)] text-foreground">
                      {formatCurrency(invoice.amount, invoice.currency)}
                    </td>
                    <td className="px-5 py-4 font-[family-name:var(--font-tech-mono)] text-[12px] text-destructive/80">
                      {days}d
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        {stage && (
                          <span
                            className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] font-semibold uppercase tracking-widest ${stage.className}`}
                          >
                            {stage.label}
                          </span>
                        )}
                        {invoice.next_stage && (
                          <div className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
                            // next: {stageNames[invoice.next_stage]}
                            {invoice.next_stage_scheduled && (
                              <> · {formatDate(invoice.next_stage_scheduled)}</>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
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
