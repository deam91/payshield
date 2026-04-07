"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import type { Task } from "@/types";

const statusOrder = ["todo", "in_progress", "done"] as const;
type TaskStatus = (typeof statusOrder)[number];

const statusLabels: Record<TaskStatus, string> = {
  todo: "todo",
  in_progress: "in_progress",
  done: "done",
};

const statusTone: Record<TaskStatus, string> = {
  todo: "border-border/60 bg-background/40 text-muted-foreground",
  in_progress: "border-primary/40 bg-primary/10 text-primary",
  done: "border-tertiary/40 bg-tertiary/10 text-tertiary",
};

const priorityColors: Record<string, string> = {
  high: "bg-destructive",
  medium: "bg-amber-500/80",
  low: "bg-tertiary/80",
};

const pillBase =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-colors";
const timerBtnClass =
  "inline-flex shrink-0 items-center gap-1 rounded-md border border-border/60 bg-background/60 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground transition-all hover:border-primary/60 hover:bg-background hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

export function TaskCard({
  task,
  onStartTimer,
}: {
  task: Task;
  onStartTimer?: (projectId: string) => void;
}) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  async function cycleStatus() {
    const currentIndex = statusOrder.indexOf(task.status as TaskStatus);
    const nextStatus = statusOrder[(currentIndex + 1) % statusOrder.length];

    await supabase
      .from("tasks")
      .update({ status: nextStatus })
      .eq("id", task.id);
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
  }

  const status = task.status as TaskStatus;
  const isLive = status === "in_progress";

  return (
    <div className="group flex items-center gap-3 rounded-md border border-border/60 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] transition-all hover:border-primary/40 hover:bg-background/50">
      {/* Priority dot */}
      <span
        className={`size-2 shrink-0 rounded-full ${priorityColors[task.priority]}`}
        title={`${task.priority} priority`}
      />

      {/* Title */}
      <Link
        href={`/tasks?project=${task.project_id}`}
        className="min-w-0 flex-1 truncate text-[11px] uppercase tracking-wider text-foreground/90 transition-colors group-hover:text-primary"
      >
        {task.title}
      </Link>

      {/* Due date */}
      {task.due_date && (
        <span className="hidden shrink-0 text-[9px] uppercase tracking-widest text-muted-foreground/70 sm:inline">
          // due {formatDate(task.due_date)}
        </span>
      )}

      {/* Status pill (clickable to cycle) */}
      <button
        type="button"
        onClick={cycleStatus}
        className={`${pillBase} ${statusTone[status]} shrink-0 hover:opacity-80`}
      >
        {isLive && (
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
        )}
        <span className="text-primary/60">$</span> {statusLabels[status]}
      </button>

      {/* Start Timer */}
      {status !== "done" && onStartTimer && (
        <button
          type="button"
          onClick={() => onStartTimer(task.project_id)}
          className={timerBtnClass}
          title="Start timer for this task"
        >
          <span className="text-primary/60">$</span> ▶
        </button>
      )}
    </div>
  );
}
