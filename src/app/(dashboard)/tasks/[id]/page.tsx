import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { TaskDetailClient } from "@/components/tasks/task-detail-client";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ClockIcon, ClipboardDocumentCheckIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import type { Task, Project, TimeEntry } from "@/types";

const statusStyles: Record<string, string> = {
  todo: "bg-muted text-muted-foreground",
  in_progress: "bg-primary/20 text-primary",
  done: "bg-tertiary/20 text-tertiary",
};

const priorityStyles: Record<string, string> = {
  high: "bg-destructive/20 text-destructive",
  medium: "bg-amber-500/20 text-amber-400",
  low: "bg-tertiary/20 text-tertiary",
};

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [taskRes, timeRes, projectsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("*, project:projects(id, name, hourly_rate)")
      .eq("id", id)
      .single(),
    supabase
      .from("time_entries")
      .select("*")
      .eq("task_id", id)
      .order("start_time", { ascending: false })
      .limit(20),
    supabase.from("projects").select("id, name").order("name"),
  ]);

  if (!taskRes.data) notFound();

  const task = taskRes.data as Task;
  const timeEntries = (timeRes.data ?? []) as TimeEntry[];
  const projects = (projectsRes.data ?? []) as Project[];

  const totalMinutes = timeEntries.reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <Link href="/tasks" className="hover:text-primary transition-colors">
            Tasks
          </Link>
          <span>/</span>
          {task.project && (
            <>
              <Link
                href={`/projects/${task.project_id}`}
                className="hover:text-primary transition-colors"
              >
                {task.project.name}
              </Link>
              <span>/</span>
            </>
          )}
        </div>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">
              {task.title}
            </h1>
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className={`border-0 capitalize ${statusStyles[task.status]}`}
              >
                {task.status.replace("_", " ")}
              </Badge>
              <Badge
                variant="secondary"
                className={`border-0 capitalize ${priorityStyles[task.priority]}`}
              >
                {task.priority}
              </Badge>
              {task.due_date && (
                <span className="text-xs text-muted-foreground">
                  Due {formatDate(task.due_date)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Editable form */}
      <TaskDetailClient task={task} projects={projects} />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="bg-card p-5 rounded-xl border-l-4 border-primary">
          <div className="flex justify-between items-start mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Time Logged
            </p>
            <ClockIcon className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-primary">
            {totalMinutes > 0 ? formatDuration(totalMinutes) : "0m"}
          </p>
        </div>

        <div className="bg-card p-5 rounded-xl border-l-4 border-tertiary">
          <div className="flex justify-between items-start mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Status
            </p>
            <ClipboardDocumentCheckIcon className="size-4 text-tertiary" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-tertiary capitalize">
            {task.status.replace("_", " ")}
          </p>
          {task.status_changed_at && (
            <p className="text-[10px] text-muted-foreground mt-1">
              Changed {getRelativeTime(task.status_changed_at)}
            </p>
          )}
        </div>
      </div>

      {/* Time Log */}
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
        {timeEntries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No time logged for this task yet.
          </p>
        ) : (
          <div className="bg-surface-low rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-high text-muted-foreground text-[10px] uppercase tracking-widest">
                <tr>
                  <th className="px-6 py-3 font-semibold">Date</th>
                  <th className="px-6 py-3 font-semibold">Description</th>
                  <th className="px-6 py-3 font-semibold text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {timeEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-white/5 transition-colors"
                  >
                    <td className="px-6 py-3 text-muted-foreground">
                      {formatDate(entry.start_time)}
                    </td>
                    <td className="px-6 py-3 text-foreground">
                      {entry.description || "—"}
                    </td>
                    <td className="px-6 py-3 text-right font-mono">
                      {entry.duration_minutes
                        ? formatDuration(entry.duration_minutes)
                        : entry.is_running
                          ? "running..."
                          : "0m"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Activity */}
      <section>
        <h2 className="text-xl font-semibold tracking-tight mb-4">Activity</h2>
        <div className="space-y-3">
          {task.status_changed_at && (
            <div className="flex items-center gap-3 text-sm">
              <span className="size-2 rounded-full bg-primary" />
              <span className="text-foreground">
                Status changed to{" "}
                <span className="font-medium capitalize">
                  {task.status.replace("_", " ")}
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                {getRelativeTime(task.status_changed_at)}
              </span>
            </div>
          )}
          <div className="flex items-center gap-3 text-sm">
            <span className="size-2 rounded-full bg-muted-foreground" />
            <span className="text-foreground">Task created</span>
            <span className="text-xs text-muted-foreground">
              {getRelativeTime(task.created_at)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
