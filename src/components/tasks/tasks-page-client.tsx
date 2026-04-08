"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchTasksWithProjects, fetchAllProjects } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  TerminalCard,
  TerminalFieldWrap,
  WindowChrome,
  terminalInputClass,
} from "@/components/shared/terminal";
import {
  TaskFilters,
  loadFilters,
  loadView,
  type TaskFiltersState,
} from "./task-filters";
import { TaskBoard } from "./task-board";
import { TaskGroupedList } from "./task-grouped-list";
import { TaskSheet } from "./task-sheet";
import type { Task } from "@/types";

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";

export function TasksPageClient() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const { data: tasks = [] } = useQuery({
    queryKey: queryKeys.tasks.list(),
    queryFn: () => fetchTasksWithProjects(supabase),
  });

  const { data: projects = [] } = useQuery({
    queryKey: queryKeys.projects.list("all"),
    queryFn: () => fetchAllProjects(supabase),
  });

  useRealtimeInvalidation(["tasks"]);

  const [view, setView] = useState<"board" | "list">("board");
  const [filters, setFilters] = useState<TaskFiltersState>({
    projectId: "",
    status: "",
    priority: "",
  });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);

  // Load persisted state on mount
  useEffect(() => {
    setFilters(loadFilters());
    setView(loadView());
  }, []);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filters.projectId && t.project_id !== filters.projectId) return false;
      if (filters.priority && t.priority !== filters.priority) return false;
      return true;
    });
  }, [tasks, filters]);

  const handleTaskMove = useCallback(
    async (taskId: string, newStatus: string) => {
      const supabase = createClient();
      await supabase
        .from("tasks")
        .update({ status: newStatus })
        .eq("id", taskId);
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    },
    [queryClient]
  );

  function handleTaskClick(task: Task) {
    setSelectedTask(task);
    setSheetOpen(true);
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    setAdding(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setAdding(false);
      return;
    }

    // Use first project or filtered project
    const projectId = filters.projectId || projects[0]?.id;
    if (!projectId) {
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
  }

  if (projects.length === 0) {
    return (
      <TerminalCard>
        <WindowChrome
          title="~/payshield/tasks/empty"
          tag="noop"
          tagTone="muted"
        />
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
            $ no_projects
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // create a project to start adding tasks
          </p>
          <Link href="/projects/new" className={cn(primaryBtnClass, "mt-2")}>
            $ go_to_projects
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        </div>
      </TerminalCard>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // {filteredTasks.length}{" "}
          {filteredTasks.length === 1 ? "task" : "tasks"} · view: {view}
          {filters.projectId && " · filtered"}
        </p>
        <TaskFilters
          projects={projects}
          filters={filters}
          onFiltersChange={setFilters}
          view={view}
          onViewChange={setView}
        />
      </div>

      {/* Quick add */}
      <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2">
        <TerminalFieldWrap className="min-w-0 flex-1">
          <Input
            placeholder="add_task..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={adding}
            className={cn(terminalInputClass, "w-full")}
          />
        </TerminalFieldWrap>
        <button
          type="submit"
          disabled={adding || !newTitle.trim()}
          className={primaryBtnClass}
        >
          $ {adding ? "adding..." : "add"}
          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-0.5"
          >
            →
          </span>
        </button>
      </form>

      {/* Board or List view */}
      {view === "board" ? (
        <TaskBoard
          tasks={filteredTasks}
          onTaskClick={handleTaskClick}
          onTaskMove={handleTaskMove}
        />
      ) : (
        <TaskGroupedList tasks={filteredTasks} onTaskClick={handleTaskClick} />
      )}

      {/* Side sheet */}
      <TaskSheet
        task={selectedTask}
        projects={projects}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  );
}
