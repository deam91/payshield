"use client";

import { MilestoneCard } from "@/components/milestones/milestone-card";
import { MilestoneForm } from "@/components/milestones/milestone-form";
import { ProjectStatusActions } from "@/components/projects/project-status-actions";
import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { TaskList } from "@/components/tasks/task-list";
import {
    Dialog,
    DialogContent,
} from "@/components/ui/dialog";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import {
    fetchProjectDetail,
    fetchProjectExpenses,
    fetchProjectTasks,
    fetchProjectTimeEntries,
    fetchProjectTotalTime,
    fetchProjectWeeklyTime,
} from "@/lib/supabase/queries";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Milestone } from "@/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

interface ProjectDetailClientProps {
  id: string;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

function StatRow({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "primary" | "muted";
}) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/30 py-2 last:border-b-0">
      <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
        <span className="text-primary/60">$</span> {label}{" "}
        <span className="opacity-30">→</span>
      </span>
      <span
        className={`font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest ${
          tone === "primary"
            ? "text-primary"
            : tone === "muted"
              ? "text-muted-foreground/70"
              : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function ProjectDetailClient({ id }: ProjectDetailClientProps) {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [togglingPortal, setTogglingPortal] = useState(false);
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);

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

  useRealtimeInvalidation([
    "projects",
    "tasks",
    "time_entries",
    "expenses",
    "milestones",
  ]);

  async function handleTogglePortal() {
    if (!project) return;
    setTogglingPortal(true);
    try {
      await supabase
        .from("projects")
        .update({ portal_enabled: !project.portal_enabled })
        .eq("id", id);
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(id) });
      toast.success(
        project.portal_enabled ? "Portal disabled" : "Portal enabled"
      );
    } finally {
      setTogglingPortal(false);
    }
  }

  function handleCopyPortalLink() {
    if (!project?.portal_token) return;
    const url = `${window.location.origin}/portal/${project.portal_token}`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success("Portal link copied");
    });
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-primary">
          $ loading_project<span className="animate-pulse">...</span>
        </p>
      </div>
    );
  }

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

  const expenseTotal = expenses.reduce((sum, e) => sum + e.amount, 0);

  const slug = project.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40) || "project";

  const sortedMilestones = [...milestones].sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 font-[family-name:var(--font-tech-mono)]">
        <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground/70">
          <Link href="/projects" className="hover:text-foreground">
            ~/payshield/projects
          </Link>
          <span className="text-muted-foreground/40">/</span>
          <span className="text-foreground">{slug}</span>
          <span className="text-muted-foreground/40">·</span>
          <span>// created {formatDate(project.created_at)}</span>
          <ProjectStatusBadge status={project.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/projects" className={ghostBtnClass}>
            ← $ back
          </Link>
          <Link href={`/projects/${id}/edit`} className={ghostBtnClass}>
            $ edit
          </Link>
          {project.portal_enabled && project.portal_token ? (
            <>
              <button
                type="button"
                onClick={handleCopyPortalLink}
                className={ghostBtnClass}
              >
                $ copy_portal_link
              </button>
              <button
                type="button"
                onClick={handleTogglePortal}
                disabled={togglingPortal}
                className={ghostBtnClass}
              >
                {togglingPortal ? "$ updating..." : "$ disable_portal"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleTogglePortal}
              disabled={togglingPortal}
              className={ghostBtnClass}
            >
              {togglingPortal ? "$ updating..." : "$ enable_portal"}
            </button>
          )}
          <ProjectStatusActions project={project} />
        </div>
      </div>

      {/* Title strip */}
      <div className="space-y-2">
        <h2 className="text-[clamp(1.25rem,2.4vw,1.75rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
          {project.name}
          <span className="text-muted-foreground">.</span>
        </h2>
        {project.description && (
          <p className="max-w-3xl font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground/80">
            // {project.description}
          </p>
        )}
      </div>

      {/* Bento grid */}
      <div className="grid gap-4 lg:grid-cols-6">
        {/* Client card */}
        <TerminalCard className="lg:col-span-2">
          <WindowChrome
            title={`~/projects/${slug}/client`}
            tag="meta"
            tagTone="muted"
          />
          <div className="space-y-3 p-4 font-[family-name:var(--font-tech-mono)]">
            {project.client ? (
              <>
                <StatRow
                  label="name"
                  value={
                    <Link
                      href={`/clients/${project.client_id}`}
                      className="text-primary hover:text-primary/80 hover:underline"
                    >
                      {project.client.name}
                    </Link>
                  }
                  tone="primary"
                />
                {project.client.email && (
                  <StatRow
                    label="email"
                    value={
                      <span className="normal-case tracking-normal text-foreground/90">
                        {project.client.email}
                      </span>
                    }
                  />
                )}
                <StatRow
                  label="rate_type"
                  value={project.rate_type}
                  tone="muted"
                />
              </>
            ) : (
              <p className="py-4 text-center text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // no client assigned
              </p>
            )}
          </div>
        </TerminalCard>

        {/* Stats card */}
        <TerminalCard className="lg:col-span-4">
          <WindowChrome
            title={`~/projects/${slug}/stats`}
            tag="live"
            tagTone="primary"
            live={project.status === "active"}
          />
          <div className="grid gap-0 p-4 sm:grid-cols-2">
            <div className="sm:pr-4">
              <StatRow
                label="total_hours"
                value={`${totalHours.toFixed(1)}h`}
                tone="primary"
              />
              <StatRow
                label="hours_this_week"
                value={`${hoursThisWeek.toFixed(1)}h`}
              />
            </div>
            <div className="sm:pl-4">
              <StatRow
                label="tasks_done"
                value={`${tasksDone}/${tasksTotal}`}
                tone="primary"
              />
              <StatRow
                label={project.rate_type === "hourly" ? "revenue" : "budget"}
                value={
                  revenue != null
                    ? formatCurrency(revenue)
                    : project.budget != null
                      ? `${formatCurrency(expenseTotal)} / ${formatCurrency(project.budget)}`
                      : "-"
                }
                tone="primary"
              />
            </div>
          </div>
        </TerminalCard>

        {/* Milestones card */}
        <TerminalCard className="lg:col-span-6">
          <WindowChrome
            title={`~/projects/${slug}/milestones`}
            tag={milestones.length > 0 ? `${milestones.length}` : "empty"}
            tagTone={milestones.length > 0 ? "primary" : "muted"}
          />
          <div className="space-y-3 p-4">
            {sortedMilestones.length === 0 ? (
              <p className="py-6 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // no milestones yet
              </p>
            ) : (
              sortedMilestones.map((m, i) => (
                <MilestoneCard key={m.id} milestone={m} index={i} />
              ))
            )}
            <button
              type="button"
              onClick={() => {
                setEditingMilestone(null);
                setShowMilestoneDialog(true);
              }}
              className="w-full rounded-md border border-dashed border-border/60 bg-background/30 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-primary/40 hover:bg-background/50 hover:text-foreground"
            >
              $ + add_milestone
            </button>
          </div>
        </TerminalCard>

        {/* Tasks card */}
        <TerminalCard className="lg:col-span-6">
          <WindowChrome
            title={`~/projects/${slug}/tasks`}
            tag={tasksTotal > 0 ? `${tasksTotal}` : "empty"}
            tagTone={tasksTotal > 0 ? "primary" : "muted"}
          />
          <div className="p-4">
            <TaskList tasks={tasks} projectId={id} />
          </div>
        </TerminalCard>

        {/* Time log card */}
        <TerminalCard className="lg:col-span-4">
          <WindowChrome
            title={`~/projects/${slug}/time_log`}
            tag={recentTimeEntries.length > 0 ? `${recentTimeEntries.length}` : "empty"}
            tagTone={recentTimeEntries.length > 0 ? "primary" : "muted"}
          />
          <div className="p-4">
            {recentTimeEntries.length === 0 ? (
              <p className="py-6 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // no time logged yet · start a timer from tasks above
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse font-[family-name:var(--font-tech-mono)]">
                  <thead>
                    <tr className="border-b border-border/60 bg-background/30">
                      {["› date", "› description", "› duration", "› billable"].map(
                        (h) => (
                          <th
                            key={h}
                            className="px-3 py-2 text-left text-[9px] uppercase tracking-widest text-muted-foreground/60"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {recentTimeEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-b border-border/30 last:border-b-0"
                      >
                        <td className="px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground/80">
                          {formatDate(entry.start_time)}
                        </td>
                        <td className="px-3 py-2 text-[11px] text-foreground/90">
                          {entry.description || (
                            <span className="text-muted-foreground/50">--</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right text-[11px] uppercase tracking-widest text-foreground/90">
                          {entry.duration_minutes
                            ? formatDuration(entry.duration_minutes)
                            : entry.is_running
                              ? "running..."
                              : "0m"}
                        </td>
                        <td className="px-3 py-2 text-[10px] uppercase tracking-widest">
                          {entry.is_billable ? (
                            <span className="text-primary">$ yes</span>
                          ) : (
                            <span className="text-muted-foreground/50">--</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="pt-3">
              <Link
                href="/time"
                className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/80 hover:text-primary"
              >
                $ view_all →
              </Link>
            </div>
          </div>
        </TerminalCard>

        {/* Expenses card */}
        <TerminalCard className="lg:col-span-2">
          <WindowChrome
            title={`~/projects/${slug}/expenses`}
            tag={expenses.length > 0 ? `${expenses.length}` : "empty"}
            tagTone={expenses.length > 0 ? "primary" : "muted"}
          />
          <div className="p-4 font-[family-name:var(--font-tech-mono)]">
            {expenses.length === 0 ? (
              <p className="py-6 text-center text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // no expenses linked
              </p>
            ) : (
              <ul className="space-y-2">
                {expenses.slice(0, 6).map((expense) => (
                  <li
                    key={expense.id}
                    className="flex items-start justify-between gap-2 border-b border-border/30 pb-2 last:border-b-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] uppercase tracking-widest text-foreground/90">
                        {expense.description}
                      </p>
                      <p className="text-[9px] uppercase tracking-widest text-muted-foreground/60">
                        // {expense.category} · {formatDate(expense.date)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-foreground/90">
                      {formatCurrency(expense.amount, expense.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="pt-3">
              <Link
                href="/expenses"
                className="text-[10px] uppercase tracking-widest text-primary/80 hover:text-primary"
              >
                $ view_all →
              </Link>
            </div>
          </div>
        </TerminalCard>
      </div>

      <Dialog
        open={showMilestoneDialog}
        onOpenChange={(open) => {
          setShowMilestoneDialog(open);
          if (!open) setEditingMilestone(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="flex w-[92vw] max-w-lg flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl ring-0"
        >
          <WindowChrome
            title={`~/projects/${slug}/milestones/${editingMilestone ? "edit" : "new"}`}
            tag={editingMilestone ? "edit" : "new"}
            tagTone="primary"
          />
          <div className="max-h-[80vh] overflow-y-auto p-5">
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
