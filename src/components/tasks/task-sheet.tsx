"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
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
import {
  PlayIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/outline";
import type { Task, Project } from "@/types";

interface TaskSheetProps {
  task: Task | null;
  projects: Project[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATUS_LABELS: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};
const STATUS_COLORS: Record<string, string> = {
  todo: "bg-muted text-muted-foreground",
  in_progress: "bg-primary/15 text-primary",
  done: "bg-tertiary/15 text-tertiary",
};
const PRIORITY_LABELS: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};
const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-warning/15 text-warning",
  low: "bg-muted text-muted-foreground",
};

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

  const projectName = projects.find((p) => p.id === task.project_id)?.name;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-lg overflow-y-auto p-0">
        {/* Header: Title */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-start gap-2">
            <SheetTitle className="flex-1">
              <Input
                defaultValue={task.title}
                onBlur={(e) => {
                  if (e.target.value !== task.title) save("title", e.target.value);
                }}
                className="text-lg font-semibold border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 h-auto"
              />
            </SheetTitle>
            <Link
              href={`/tasks/${task.id}`}
              className="text-muted-foreground hover:text-primary mt-1 shrink-0"
            >
              <ArrowTopRightOnSquareIcon className="size-4" />
            </Link>
          </div>

          {/* Status & Priority badges */}
          <div className="flex items-center gap-2 mt-2">
            <Badge className={`border-0 text-xs ${STATUS_COLORS[task.status]}`}>
              {STATUS_LABELS[task.status] ?? task.status}
            </Badge>
            <Badge className={`border-0 text-xs ${PRIORITY_COLORS[task.priority]}`}>
              {PRIORITY_LABELS[task.priority] ?? task.priority}
            </Badge>
            {projectName && (
              <Badge variant="outline" className="text-xs">
                {projectName}
              </Badge>
            )}
          </div>
        </SheetHeader>

        {/* Body */}
        <div className="px-6 py-5 space-y-6">
          {/* Description */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Description
            </Label>
            <Textarea
              defaultValue={task.description ?? ""}
              placeholder="Add a description..."
              rows={6}
              className="text-sm"
              onBlur={(e) => {
                const val = e.target.value || null;
                if (val !== task.description) save("description", val);
              }}
            />
          </div>

          {/* Metadata */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Details
            </p>
            <div className="divide-y divide-border rounded-lg border">
              {/* Status */}
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm text-muted-foreground">Status</span>
                <Select
                  value={task.status}
                  onValueChange={(v) => { if (v) save("status", v); }}
                >
                  <SelectTrigger className="w-auto border-0 bg-transparent shadow-none h-7 px-2 text-sm">
                    <SelectValue>
                      {STATUS_LABELS[task.status] ?? task.status}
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
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm text-muted-foreground">Priority</span>
                <Select
                  value={task.priority}
                  onValueChange={(v) => { if (v) save("priority", v); }}
                >
                  <SelectTrigger className="w-auto border-0 bg-transparent shadow-none h-7 px-2 text-sm">
                    <SelectValue>
                      {PRIORITY_LABELS[task.priority] ?? task.priority}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Project */}
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm text-muted-foreground">Project</span>
                <Select
                  value={task.project_id}
                  onValueChange={(v) => { if (v) save("project_id", v); }}
                >
                  <SelectTrigger className="w-auto border-0 bg-transparent shadow-none h-7 px-2 text-sm max-w-48">
                    <SelectValue placeholder="None">
                      {projectName ?? "None"}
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
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm text-muted-foreground">Due date</span>
                <Input
                  type="date"
                  defaultValue={task.due_date ?? ""}
                  onChange={(e) => save("due_date", e.target.value || null)}
                  className="w-auto border-0 bg-transparent shadow-none h-7 px-2 text-sm text-right"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2 border-t border-border">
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
        </div>
      </SheetContent>
    </Sheet>
  );
}
