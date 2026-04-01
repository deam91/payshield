import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns";
import { Button } from "@/components/ui/button";
import { StatCards } from "@/components/dashboard/stat-cards";
import { OverdueList } from "@/components/dashboard/overdue-list";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { PlusIcon, PlayIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import type { Invoice, TimeEntry, ReminderStage } from "@/types";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function DashboardPage() {
  const supabase = await createClient();
  const now = new Date();

  // Fetch data in parallel
  const [invoicesRes, overdueRes, timeRes, remindersRes, pendingRemindersRes] = await Promise.all([
    // All non-draft invoices for stats + activity
    supabase
      .from("invoices")
      .select("*, client:clients(*)")
      .neq("status", "draft")
      .order("created_at", { ascending: false }),

    // Overdue invoices specifically
    supabase
      .from("invoices")
      .select("*, client:clients(*)")
      .eq("status", "overdue")
      .order("due_date", { ascending: true })
      .limit(5),

    // Time entries this week
    supabase
      .from("time_entries")
      .select("*")
      .gte("start_time", startOfWeek(now, { weekStartsOn: 1 }).toISOString())
      .lte("start_time", endOfWeek(now, { weekStartsOn: 1 }).toISOString()),

    // Latest reminder stages for overdue invoices (sent)
    supabase
      .from("reminder_stages")
      .select("invoice_id, stage")
      .not("sent_at", "is", null)
      .order("stage_number", { ascending: false }),

    // Next pending reminder stages (unsent)
    supabase
      .from("reminder_stages")
      .select("invoice_id, stage, scheduled_for")
      .is("sent_at", null)
      .eq("is_paused", false)
      .eq("is_skipped", false)
      .order("stage_number", { ascending: true }),
  ]);

  const invoices = (invoicesRes.data ?? []) as Invoice[];
  const overdueInvoices = (overdueRes.data ?? []) as Invoice[];
  const timeEntries = (timeRes.data ?? []) as TimeEntry[];
  const reminderStages = (remindersRes.data ?? []) as {
    invoice_id: string;
    stage: ReminderStage;
  }[];
  const pendingStages = (pendingRemindersRes.data ?? []) as {
    invoice_id: string;
    stage: ReminderStage;
    scheduled_for: string;
  }[];

  // Build a map of invoice_id -> latest sent reminder stage
  const reminderMap = new Map<string, ReminderStage>();
  for (const r of reminderStages) {
    if (!reminderMap.has(r.invoice_id)) {
      reminderMap.set(r.invoice_id, r.stage);
    }
  }

  // Build a map of invoice_id -> next pending stage
  const nextStageMap = new Map<string, { stage: ReminderStage; scheduled_for: string }>();
  for (const r of pendingStages) {
    if (!nextStageMap.has(r.invoice_id)) {
      nextStageMap.set(r.invoice_id, { stage: r.stage, scheduled_for: r.scheduled_for });
    }
  }

  // Compute stats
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

  return (
    <div className="space-y-6">
      <RealtimeRefresher tables={["invoices", "time_entries", "reminder_stages"]} />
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
            className="bg-primary-container text-primary-foreground hover:bg-primary-container/90"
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
