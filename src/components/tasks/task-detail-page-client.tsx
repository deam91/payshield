"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchTaskDetail,
  fetchTaskTimeEntries,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { cn } from "@/lib/utils";
import {
  TerminalCard,
  WindowChrome,
} from "@/components/shared/terminal";
import { TaskDetailClient } from "@/components/tasks/task-detail-client";
import { formatDate } from "@/lib/utils";

interface TaskDetailPageClientProps {
  id: string;
  userId: string;
}

const statusPillTone: Record<string, string> = {
  todo: "border-border/60 bg-background/40 text-muted-foreground",
  in_progress: "border-primary/40 bg-primary/10 text-primary",
  done: "border-tertiary/40 bg-tertiary/10 text-tertiary",
};

const priorityPillTone: Record<string, string> = {
  high: "border-destructive/40 bg-destructive/10 text-destructive",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  low: "border-tertiary/40 bg-tertiary/10 text-tertiary",
};

const pillBase =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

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

export function TaskDetailPageClient({ id, userId }: TaskDetailPageClientProps) {
  const supabase = createClient();

  const { data: task } = useQuery({
    queryKey: queryKeys.tasks.detail(id),
    queryFn: () => fetchTaskDetail(supabase, id),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.byTask(id),
    queryFn: () => fetchTaskTimeEntries(supabase, id),
  });

  useRealtimeInvalidation(["tasks", "time_entries"]);

  if (!task) return null;

  const totalMinutes = timeEntries.reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Breadcrumbs + title pill row */}
      <div className="flex flex-wrap items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/80">
        <Link href="/tasks" className="hover:text-primary transition-colors">
          $ tasks
        </Link>
        <span className="text-muted-foreground/40">/</span>
        {task.project && (
          <>
            <Link
              href={`/projects/${task.project_id}`}
              className="hover:text-primary transition-colors"
            >
              {task.project.name}
            </Link>
            <span className="text-muted-foreground/40">/</span>
          </>
        )}
        <span className="truncate text-foreground/90">{task.title}</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn(pillBase, statusPillTone[task.status])}>
          {task.status.replace("_", "_")}
        </span>
        <span className={cn(pillBase, priorityPillTone[task.priority])}>
          {task.priority}
        </span>
        {task.due_date && (
          <span
            className={cn(
              pillBase,
              "border-border/60 bg-background/40 text-muted-foreground"
            )}
          >
            due {formatDate(task.due_date)}
          </span>
        )}
      </div>

      {/* Bento layout */}
      <div className="grid gap-5 lg:grid-cols-6">
        <div className="lg:col-span-4">
          <TaskDetailClient id={id} userId={userId} />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-2">
          {/* Stats */}
          <TerminalCard>
            <WindowChrome
              title="~/payshield/tasks/stats"
              tag="metrics"
              tagTone="primary"
            />
            <div className="flex flex-col gap-3 p-5 font-[family-name:var(--font-tech-mono)]">
              <div>
                <p className="text-[9px] uppercase tracking-widest text-muted-foreground/70">
                  // time_logged
                </p>
                <p className="mt-1 text-[clamp(1.25rem,3vw,1.5rem)] font-semibold tabular-nums leading-none text-primary">
                  {totalMinutes > 0 ? formatDuration(totalMinutes) : "0m"}
                </p>
              </div>
              <div className="border-t border-dashed border-border/40 pt-3">
                <p className="text-[9px] uppercase tracking-widest text-muted-foreground/70">
                  // status
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-tertiary">
                  {task.status.replace("_", " ")}
                </p>
                {task.status_changed_at && (
                  <p className="mt-1 text-[9px] uppercase tracking-widest text-muted-foreground/60">
                    {getRelativeTime(task.status_changed_at)}
                  </p>
                )}
              </div>
            </div>
          </TerminalCard>

          {/* Activity */}
          <TerminalCard>
            <WindowChrome
              title="~/payshield/tasks/activity"
              tag="log"
              tagTone="muted"
            />
            <div className="flex flex-col gap-2 p-5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest">
              {task.status_changed_at && (
                <div className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="text-foreground/90">
                    status → {task.status.replace("_", " ")}
                  </span>
                  <span className="ml-auto text-muted-foreground/70">
                    {getRelativeTime(task.status_changed_at)}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                <span className="text-foreground/90">task created</span>
                <span className="ml-auto text-muted-foreground/70">
                  {getRelativeTime(task.created_at)}
                </span>
              </div>
            </div>
          </TerminalCard>
        </div>
      </div>

      {/* Time Log */}
      <TerminalCard>
        <WindowChrome
          title="~/payshield/tasks/time_log"
          tag={
            timeEntries.length > 0 ? formatDuration(totalMinutes) : "empty"
          }
          tagTone={timeEntries.length > 0 ? "primary" : "muted"}
        />
        <div className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // date · description · duration
            </p>
            <Link
              href="/time"
              className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/80 hover:text-primary"
            >
              $ view_all →
            </Link>
          </div>
          {timeEntries.length === 0 ? (
            <p className="py-6 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/50">
              // no_entries_logged
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {timeEntries.map((entry, i) => {
                const rowIndex = String(i + 1).padStart(2, "0");
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2 rounded-md border border-border/60 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest"
                  >
                    <span className="text-primary/60">[#{rowIndex}]</span>
                    <span className="shrink-0 text-muted-foreground/80">
                      {formatDate(entry.start_time)}
                    </span>
                    <span className="min-w-0 flex-1 truncate normal-case tracking-normal text-muted-foreground/70">
                      {entry.description ? `· ${entry.description}` : ""}
                    </span>
                    <span className="shrink-0 tabular-nums text-primary/80">
                      {entry.is_running
                        ? "running..."
                        : entry.duration_minutes
                          ? formatDuration(entry.duration_minutes)
                          : "0m"}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </TerminalCard>
    </div>
  );
}
