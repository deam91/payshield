"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { startOfWeek } from "date-fns";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchProjectDetail,
  fetchProjectTasks,
  fetchProjectTimeEntries,
  fetchProjectWeeklyTime,
  fetchProjectTotalTime,
  fetchProjectExpenses,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProjectStatusActions } from "@/components/projects/project-status-actions";
import { TaskList } from "@/components/tasks/task-list";
import { MilestoneCard } from "@/components/milestones/milestone-card";
import { MilestoneForm } from "@/components/milestones/milestone-form";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  ClockIcon,
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  CurrencyDollarIcon,
  PencilIcon,
  PlusIcon,
  ArrowTopRightOnSquareIcon,
  LinkIcon,
} from "@heroicons/react/24/outline";
import type { Milestone } from "@/types";

interface ProjectDetailClientProps {
  id: string;
}

const statusStyles: Record<string, string> = {
  active: "bg-tertiary/20 text-tertiary",
  completed: "bg-muted text-muted-foreground",
  archived: "bg-muted text-muted-foreground/60",
};

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function ProjectDetailClient({ id }: ProjectDetailClientProps) {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [portalLinkCopied, setPortalLinkCopied] = useState(false);
  const [togglingPortal, setTogglingPortal] = useState(false);
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);

  async function handleTogglePortal() {
    if (!project) return;
    setTogglingPortal(true);
    try {
      await supabase
        .from("projects")
        .update({ portal_enabled: !project.portal_enabled })
        .eq("id", id);
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(id) });
    } finally {
      setTogglingPortal(false);
    }
  }

  function handleCopyPortalLink() {
    if (!project?.portal_token) return;
    const url = `${window.location.origin}/portal/${project.portal_token}`;
    navigator.clipboard.writeText(url).then(() => {
      setPortalLinkCopied(true);
      setTimeout(() => setPortalLinkCopied(false), 2000);
    });
  }

  const weekStart = useMemo(
    () => startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString(),
    []
  );

  const { data: project } = useQuery({
    queryKey: queryKeys.projects.detail(id),
    queryFn: () => fetchProjectDetail(supabase, id),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: queryKeys.tasks.byProject(id),
    queryFn: () => fetchProjectTasks(supabase, id),
  });

  const { data: recentTimeEntries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.byProject(id),
    queryFn: () => fetchProjectTimeEntries(supabase, id, 10),
  });

  const { data: weeklyEntries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.weeklyByProject(id, weekStart),
    queryFn: () => fetchProjectWeeklyTime(supabase, id, weekStart),
  });

  const { data: totalEntries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.totalByProject(id),
    queryFn: () => fetchProjectTotalTime(supabase, id),
  });

  const { data: expenses = [] } = useQuery({
    queryKey: queryKeys.expenses.byProject(id),
    queryFn: () => fetchProjectExpenses(supabase, id, 10),
  });

  const { data: milestones = [] } = useQuery<Milestone[]>({
    queryKey: queryKeys.milestones.byProject(id),
    queryFn: async () => {
      const res = await fetch(`/api/milestones?project_id=${id}`);
      if (!res.ok) return [];
      return res.json();
    },
  });

  useRealtimeInvalidation(["projects", "tasks", "time_entries", "expenses", "milestones"]);

  if (!project) return null;

  const totalHours =
    totalEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0) / 60;

  const hoursThisWeek =
    weeklyEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0) / 60;

  const tasksDone = tasks.filter((t) => t.status === "done").length;
  const tasksTotal = tasks.length;

  const revenue =
    project.rate_type === "hourly" && project.hourly_rate
      ? totalHours * project.hourly_rate
      : null;

  const budgetUsed =
    project.rate_type === "fixed" && project.budget
      ? expenses.reduce((sum, e) => sum + e.amount, 0)
      : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
            <Badge
              variant="secondary"
              className={`border-0 capitalize ${statusStyles[project.status]}`}
            >
              {project.status}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            {project.client && (
              <Link
                href={`/clients/${project.client_id}`}
                className="text-primary hover:underline"
              >
                {project.client.name}
              </Link>
            )}
            {project.rate_type === "hourly" && project.hourly_rate && (
              <span>{formatCurrency(project.hourly_rate)}/hr</span>
            )}
            {project.rate_type === "fixed" && project.budget && (
              <span>{formatCurrency(project.budget)} budget</span>
            )}
          </div>
          {project.description && (
            <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {project.portal_enabled && project.portal_token && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyPortalLink}
              title="Copy client portal link"
            >
              <LinkIcon className="size-3.5" data-icon="inline-start" />
              {portalLinkCopied ? "Copied!" : "Client Portal"}
            </Button>
          )}
          {!project.portal_enabled && (
            <Button
              variant="outline"
              size="sm"
              disabled={togglingPortal}
              onClick={handleTogglePortal}
              title="Enable client portal"
            >
              <ArrowTopRightOnSquareIcon className="size-3.5" data-icon="inline-start" />
              Enable Portal
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            render={<Link href={`/projects/${id}/edit`} />}
          >
            <PencilIcon className="size-3.5" data-icon="inline-start" />
            Edit
          </Button>
          <ProjectStatusActions project={project} />
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card p-6 rounded-xl border border-l-4 border-primary">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Total Hours
            </p>
            <ClockIcon className="size-5 text-primary" />
          </div>
          <p className="text-3xl font-bold tracking-tight text-primary">
            {totalHours.toFixed(1)}h
          </p>
        </div>

        <div className="bg-card p-6 rounded-xl border border-l-4 border-outline">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Hours This Week
            </p>
            <CalendarDaysIcon className="size-5 text-outline" />
          </div>
          <p className="text-3xl font-bold tracking-tight text-foreground">
            {hoursThisWeek.toFixed(1)}h
          </p>
        </div>

        <div className="bg-card p-6 rounded-xl border border-l-4 border-tertiary">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Tasks Done
            </p>
            <ClipboardDocumentCheckIcon className="size-5 text-tertiary" />
          </div>
          <p className="text-3xl font-bold tracking-tight text-tertiary">
            {tasksDone}/{tasksTotal}
          </p>
        </div>

        <div className="bg-card p-6 rounded-xl border border-l-4 border-primary-container">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              {project.rate_type === "hourly" ? "Revenue" : "Budget Used"}
            </p>
            <CurrencyDollarIcon className="size-5 text-primary-container" />
          </div>
          <p className="text-3xl font-bold tracking-tight text-primary-container">
            {revenue != null
              ? formatCurrency(revenue)
              : budgetUsed != null && project.budget
                ? `${formatCurrency(budgetUsed)} / ${formatCurrency(project.budget)}`
                : "—"}
          </p>
        </div>
      </div>

      {/* Milestones Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold tracking-tight">Milestones</h2>
            <span className="text-xs text-muted-foreground">
              {milestones.length} {milestones.length === 1 ? "milestone" : "milestones"}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingMilestone(null);
              setShowMilestoneDialog(true);
            }}
          >
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            Add Milestone
          </Button>
        </div>
        {milestones.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center gap-3">
            <p className="text-sm text-muted-foreground">No milestones yet.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingMilestone(null);
                setShowMilestoneDialog(true);
              }}
            >
              Add your first milestone
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {[...milestones]
              .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
              .map((m) => (
                <MilestoneCard key={m.id} milestone={m} />
              ))}
          </div>
        )}
      </section>

      {/* Tasks Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold tracking-tight">Tasks</h2>
          <span className="text-xs text-muted-foreground">
            {tasksTotal} {tasksTotal === 1 ? "task" : "tasks"}
          </span>
        </div>
        <TaskList tasks={tasks} projectId={id} />
      </section>

      {/* Time Log Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold tracking-tight">Time Log</h2>
          <Link
            href="/time"
            className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
          >
            View All <ArrowTopRightOnSquareIcon className="size-3" />
          </Link>
        </div>
        {recentTimeEntries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No time logged yet. Start a timer from the tasks above.
          </p>
        ) : (
          <div className="bg-surface-low rounded-xl border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-high text-muted-foreground text-[10px] uppercase tracking-widest">
                <tr>
                  <th className="px-6 py-3 font-semibold">Date</th>
                  <th className="px-6 py-3 font-semibold">Description</th>
                  <th className="px-6 py-3 font-semibold text-right">Duration</th>
                  <th className="px-6 py-3 font-semibold">Billable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentTimeEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-3 text-muted-foreground">
                      {formatDate(entry.start_time)}
                    </td>
                    <td className="px-6 py-3 text-foreground">
                      {entry.description || "—"}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-foreground">
                      {entry.duration_minutes
                        ? formatDuration(entry.duration_minutes)
                        : entry.is_running
                          ? "running..."
                          : "0m"}
                    </td>
                    <td className="px-6 py-3">
                      {entry.is_billable ? (
                        <Badge variant="outline" className="text-xs">
                          $
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Expenses Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold tracking-tight">Expenses</h2>
          <Link
            href="/expenses"
            className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
          >
            View All <ArrowTopRightOnSquareIcon className="size-3" />
          </Link>
        </div>
        {expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No expenses linked to this project.
          </p>
        ) : (
          <div className="bg-surface-low rounded-xl border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-high text-muted-foreground text-[10px] uppercase tracking-widest">
                <tr>
                  <th className="px-6 py-3 font-semibold">Date</th>
                  <th className="px-6 py-3 font-semibold">Description</th>
                  <th className="px-6 py-3 font-semibold">Category</th>
                  <th className="px-6 py-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-3 text-muted-foreground">
                      {formatDate(expense.date)}
                    </td>
                    <td className="px-6 py-3 text-foreground">
                      {expense.description}
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant="secondary" className="capitalize">
                        {expense.category}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-right font-mono">
                      {formatCurrency(expense.amount, expense.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={showMilestoneDialog}
        onOpenChange={(open) => {
          setShowMilestoneDialog(open);
          if (!open) setEditingMilestone(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingMilestone ? "Edit Milestone" : "New Milestone"}
            </DialogTitle>
          </DialogHeader>
          <MilestoneForm
            projectId={id}
            milestone={editingMilestone ?? undefined}
            onSuccess={() => {
              setShowMilestoneDialog(false);
              setEditingMilestone(null);
            }}
            onCancel={() => {
              setShowMilestoneDialog(false);
              setEditingMilestone(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
