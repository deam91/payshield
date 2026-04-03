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
import { Button } from "@/components/ui/button";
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Your freelance business at a glance
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/time" />}
          >
            <PlayIcon className="size-3.5" data-icon="inline-start" />
            Start Timer
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/expenses/new" />}
          >
            <ReceiptPercentIcon className="size-3.5" data-icon="inline-start" />
            Log Expense
          </Button>
          <Button
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            size="sm"
            render={<Link href="/invoices/new" />}
          >
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            New Invoice
          </Button>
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
