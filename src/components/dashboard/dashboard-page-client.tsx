"use client";

import { useMemo } from "react";
import Link from "next/link";
import { startOfWeek } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchInvoicesWithClients,
  fetchOverdueInvoices,
  fetchWeeklyTimeEntries,
  fetchSentReminderStages,
  fetchPendingReminderStages,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { StatCards } from "@/components/dashboard/stat-cards";
import { OverdueList } from "@/components/dashboard/overdue-list";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { PlusIcon, PlayIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import { startOfMonth, endOfMonth } from "date-fns";
import type { ReminderStage } from "@/types";

export function DashboardPageClient() {
  const supabase = createClient();

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString().slice(0, 10);

  const { data: invoices = [] } = useQuery({
    queryKey: queryKeys.invoices.list(),
    queryFn: () => fetchInvoicesWithClients(supabase),
  });

  const { data: overdueInvoices = [] } = useQuery({
    queryKey: queryKeys.invoices.overdue(),
    queryFn: () => fetchOverdueInvoices(supabase),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.weekly(weekStartKey),
    queryFn: () => fetchWeeklyTimeEntries(supabase, weekStartKey),
  });

  const { data: reminderStages = [] } = useQuery({
    queryKey: queryKeys.reminderStages.sent(),
    queryFn: () => fetchSentReminderStages(supabase),
  });

  const { data: pendingStages = [] } = useQuery({
    queryKey: queryKeys.reminderStages.pending(),
    queryFn: () => fetchPendingReminderStages(supabase),
  });

  useRealtimeInvalidation(["invoices", "invoice_metrics", "time_entries", "reminder_stages"]);

  const { outstanding, overdue, paidThisMonth, hoursThisWeek, overdueWithStages } =
    useMemo(() => {
      const unpaidStatuses = new Set(["sent", "viewed", "overdue"]);
      const outstanding = invoices
        .filter((i) => unpaidStatuses.has(i.status))
        .reduce((sum, i) => sum + i.amount, 0);

      const overdue = overdueInvoices.reduce((sum, i) => sum + i.amount, 0);

      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);
      const paidThisMonth = invoices
        .filter((i) => {
          if (i.status !== "paid" || !i.paid_date) return false;
          const d = new Date(i.paid_date);
          return d >= monthStart && d <= monthEnd;
        })
        .reduce((sum, i) => sum + i.amount, 0);

      const hoursThisWeek =
        timeEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0) / 60;

      // Build a map of invoice_id -> latest sent reminder stage
      const reminderMap = new Map<string, ReminderStage>();
      for (const r of reminderStages) {
        if (!reminderMap.has(r.invoice_id)) {
          reminderMap.set(r.invoice_id, r.stage);
        }
      }

      // Build a map of invoice_id -> next pending stage
      const nextStageMap = new Map<
        string,
        { stage: ReminderStage; scheduled_for: string }
      >();
      for (const r of pendingStages) {
        if (!nextStageMap.has(r.invoice_id)) {
          nextStageMap.set(r.invoice_id, {
            stage: r.stage,
            scheduled_for: r.scheduled_for,
          });
        }
      }

      // Attach reminder stages to overdue invoices
      const overdueWithStages = overdueInvoices.map((inv) => {
        const next = nextStageMap.get(inv.id);
        return {
          ...inv,
          reminder_stage: reminderMap.get(inv.id) ?? null,
          next_stage: next?.stage ?? null,
          next_stage_scheduled: next?.scheduled_for ?? null,
        };
      });

      return { outstanding, overdue, paidThisMonth, hoursThisWeek, overdueWithStages };
    }, [invoices, overdueInvoices, timeEntries, reminderStages, pendingStages]);

  return (
    <div className="space-y-8">
      <div className="fade-up flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="space-y-3">
          <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
            </span>
            §01 — dashboard.live
          </div>
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
            Your <span className="text-primary">business</span>
            <span className="text-muted-foreground">.</span>
          </h1>
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
            // freelance control plane · realtime
            <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/time"
            className="group inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
          >
            <PlayIcon className="size-3.5 text-primary/70" />
            $ start_timer
          </Link>
          <Link
            href="/expenses/new"
            className="group inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
          >
            <ReceiptPercentIcon className="size-3.5 text-primary/70" />
            $ log_expense
          </Link>
          <Link
            href="/invoices/new"
            className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
          >
            <PlusIcon className="size-3.5" />
            create invoice
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
        </div>
      </div>

      <StatCards
        outstanding={outstanding}
        overdue={overdue}
        overdueCount={overdueInvoices.length}
        paidThisMonth={paidThisMonth}
        hoursThisWeek={hoursThisWeek}
      />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OverdueList invoices={overdueWithStages} />
        </div>
        <ActivityFeed invoices={invoices} />
      </div>
    </div>
  );
}
