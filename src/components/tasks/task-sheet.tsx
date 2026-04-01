"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlayIcon, TrashIcon } from "@heroicons/react/24/outline";
import type { Task, Project } from "@/types";

interface TaskSheetProps {
  task: Task | null;
  projects: Project[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskSheet({
  task,
  projects,
  open,
  onOpenChange,
}: TaskSheetProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [deleting, setDeleting] = useState(false);

  const save = useCallback(
    async (field: string, value: unknown) => {
      if (!task) return;
      const updates: Record<string, unknown> = { [field]: value };
      if (field === "status") {
        updates.status_changed_at = new Date().toISOString();
      }
      await supabase.from("tasks").update(updates).eq("id", task.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    },
    [task, supabase, queryClient]
  );

  async function handleDelete() {
    if (!task) return;
    setDeleting(true);
    await supabase.from("tasks").delete().eq("id", task.id);
    setDeleting(false);
    onOpenChange(false);
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
  }

  async function handleStartTimer() {
    if (!task) return;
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
      entryId: "",
      projectId: task.project_id,
      taskId: task.id,
      startTime: now,
    };
    localStorage.setItem("payshield_running_timer", JSON.stringify(timer));
    router.push("/time");
  }

  if (!task) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            <Link
              href={`/tasks/${task.id}`}
              className="hover:text-primary transition-colors"
            >
              {task.title}
            </Link>
          </SheetTitle>
        </SheetHeader>

        <div className="px-4 space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Title</Label>
            <Input
              defaultValue={task.title}
              onBlur={(e) => {
                if (e.target.value !== task.title) save("title", e.target.value);
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Status */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Select
                value={task.status}
                onValueChange={(v) => { if (v) save("status", v); }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {(value: string) => ({ todo: "To Do", in_progress: "In Progress", done: "Done" })[value] ?? value}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Priority</Label>
              <Select
                value={task.priority}
                onValueChange={(v) => { if (v) save("priority", v); }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {(value: string) => ({ high: "High", medium: "Medium", low: "Low" })[value] ?? value}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Project */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Project</Label>
              <Select
                value={task.project_id}
                onValueChange={(v) => { if (v) save("project_id", v); }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select project">
                    {(value: string) => value ? projects.find((p) => p.id === value)?.name ?? value : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Due Date */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Due Date</Label>
              <Input
                type="date"
                defaultValue={task.due_date ?? ""}
                onChange={(e) => save("due_date", e.target.value || null)}
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Description</Label>
            <Textarea
              defaultValue={task.description ?? ""}
              placeholder="Add a description..."
              rows={4}
              onBlur={(e) => {
                const val = e.target.value || null;
                if (val !== task.description) save("description", val);
              }}
            />
          </div>
        </div>

        <SheetFooter>
          <div className="flex items-center gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={handleStartTimer}
            >
              <PlayIcon className="size-3.5" data-icon="inline-start" />
              Start Timer
            </Button>
            <div className="flex-1" />
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              <TrashIcon className="size-3.5" data-icon="inline-start" />
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
