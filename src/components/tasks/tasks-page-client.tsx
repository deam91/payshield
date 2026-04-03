"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchTasksWithProjects, fetchAllProjects } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  TaskFilters,
  loadFilters,
  loadView,
  type TaskFiltersState,
} from "./task-filters";
import { TaskBoard } from "./task-board";
import { TaskGroupedList } from "./task-grouped-list";
import { TaskSheet } from "./task-sheet";
import { PlusIcon, RectangleGroupIcon } from "@heroicons/react/24/outline";
import type { Task } from "@/types";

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
    if (!user) return;

    // Use first project or filtered project
    const projectId = filters.projectId || projects[0]?.id;
    if (!projectId) return;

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
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            Manage tasks across all projects
          </p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <RectangleGroupIcon className="size-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-4">
            Create a project first to start adding tasks.
          </p>
          <Link
            href="/projects/new"
            className="text-sm text-primary font-medium hover:underline"
          >
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {filteredTasks.length} {filteredTasks.length === 1 ? "task" : "tasks"}
            {filters.projectId && " (filtered)"}
          </p>
        </div>
      </div>

      <TaskFilters
        projects={projects}
        filters={filters}
        onFiltersChange={setFilters}
        view={view}
        onViewChange={setView}
      />

      {/* Quick add */}
      <form onSubmit={handleAddTask} className="flex gap-2">
        <Input
          placeholder="Add a task and press Enter..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          disabled={adding}
        />
        <Button
          type="submit"
          size="sm"
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          disabled={adding || !newTitle.trim()}
        >
          <PlusIcon className="size-3.5" data-icon="inline-start" />
          Add
        </Button>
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
