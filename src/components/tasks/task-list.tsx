"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { TaskCard } from "@/components/tasks/task-card";
import { Input } from "@/components/ui/input";
import {
  TerminalFieldWrap,
  terminalInputClass,
} from "@/components/shared/terminal";
import type { Task } from "@/types";

const STATUS_FILTERS = ["all", "todo", "in_progress", "done"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const primaryBtnClass =
  "group glow-primary inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";

export function TaskList({
  tasks,
  projectId,
}: {
  tasks: Task[];
  projectId: string;
}) {
  const supabase = createClient();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filtered =
    statusFilter === "all"
      ? tasks
      : tasks.filter((t) => t.status === statusFilter);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !projectId) return;

    setAdding(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setAdding(false);
      return;
    }
    await supabase.from("tasks").insert({
      user_id: user.id,
      project_id: projectId,
      title,
      status: "todo",
      priority: "medium",
    });
    setNewTitle("");
    setAdding(false);
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.timeEntries.all });
  }

  const handleStartTimer = useCallback(
    async (task: Task) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const now = new Date().toISOString();
      await supabase.from("time_entries").insert({
        user_id: user.id,
        project_id: task.project_id,
        task_id: task.id,
        start_time: now,
        is_running: true,
        is_billable: true,
      });
      const timer = {
        entryId: "", // Will be set on timer page
        projectId: task.project_id,
        taskId: task.id,
        startTime: now,
      };
      localStorage.setItem("payshield_running_timer", JSON.stringify(timer));
      router.push("/time");
    },
    [supabase, router]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Filter chips + count */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1">
          {STATUS_FILTERS.map((s) => {
            const selected = statusFilter === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`shrink-0 rounded-md border px-2.5 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest transition-all ${
                  selected
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border/60 bg-background/40 text-muted-foreground hover:border-border hover:text-foreground"
                }`}
              >
                $ {s}
              </button>
            );
          })}
        </div>
        <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
          // {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
        </p>
      </div>

      {/* Inline add */}
      <form onSubmit={addTask} className="flex items-center gap-2">
        <TerminalFieldWrap className="flex-1">
          <Input
            placeholder="add a task and press enter..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={adding || !projectId}
            className={terminalInputClass}
          />
        </TerminalFieldWrap>
        <button
          type="submit"
          disabled={adding || !newTitle.trim()}
          className={primaryBtnClass}
        >
          $ {adding ? "adding..." : "add"}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      </form>

      {/* Task rows */}
      <div className="flex flex-col gap-2">
        {filtered.length === 0 ? (
          <p className="py-8 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // no {statusFilter === "all" ? "" : `${statusFilter} `}tasks yet · add one above
          </p>
        ) : (
          filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onStartTimer={handleStartTimer}
            />
          ))
        )}
      </div>
    </div>
  );
}
