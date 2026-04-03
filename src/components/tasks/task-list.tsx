"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { TaskCard } from "@/components/tasks/task-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import type { Task } from "@/types";

type StatusFilter = "all" | "todo" | "in_progress" | "done";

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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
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
    async (projId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const now = new Date().toISOString();
      await supabase.from("time_entries").insert({
        user_id: user.id,
        project_id: projId,
        start_time: now,
        is_running: true,
        is_billable: true,
      });
      const timer = {
        entryId: "", // Will be set on timer page
        projectId: projId,
        startTime: now,
      };
      localStorage.setItem("payshield_running_timer", JSON.stringify(timer));
      router.push("/time");
    },
    [supabase, router]
  );

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex items-center gap-3">
        <Select
          value={statusFilter}
          onValueChange={(v) => { if (v) setStatusFilter(v as StatusFilter); }}
        >
          <SelectTrigger className="w-40">
            <SelectValue>
              {(value: string) => ({ all: "All Status", todo: "To Do", in_progress: "In Progress", done: "Done" })[value] ?? value}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="todo">To Do</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
        </span>
      </div>

      {/* Inline add */}
      <form onSubmit={addTask} className="flex gap-2">
        <Input
          placeholder="Add a task and press Enter..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          disabled={adding || !projectId}
        />
        <Button
          type="submit"
          size="sm"
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          disabled={adding || !newTitle.trim()}
        >
          Add
        </Button>
      </form>

      {/* Task cards */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No tasks yet. Add one above.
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
