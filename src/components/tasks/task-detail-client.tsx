"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchTaskDetail,
  fetchTaskTimeEntries,
  fetchProjectNames,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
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
import { PlayIcon } from "@heroicons/react/24/outline";

interface TaskDetailClientProps {
  id: string;
  userId: string;
}

export function TaskDetailClient({ id, userId }: TaskDetailClientProps) {
  const supabase = createClient();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: task } = useQuery({
    queryKey: queryKeys.tasks.detail(id),
    queryFn: () => fetchTaskDetail(supabase, id),
  });

  const { data: projects = [] } = useQuery({
    queryKey: queryKeys.projects.list("all"),
    queryFn: () => fetchProjectNames(supabase),
  });

  useRealtimeInvalidation(["tasks", "time_entries"]);

  const save = useCallback(
    async (field: string, value: unknown) => {
      const updates: Record<string, unknown> = { [field]: value };
      if (field === "status") {
        updates.status_changed_at = new Date().toISOString();
      }
      await supabase.from("tasks").update(updates).eq("id", id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    },
    [id, supabase, queryClient]
  );

  async function handleStartTimer() {
    if (!task) return;
    const now = new Date().toISOString();
    await supabase.from("time_entries").insert({
      user_id: userId,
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
    <div className="bg-card rounded-xl border p-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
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

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Due Date</Label>
          <Input
            type="date"
            defaultValue={task.due_date ?? ""}
            onChange={(e) => save("due_date", e.target.value || null)}
          />
        </div>
      </div>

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

      <Button variant="outline" size="sm" onClick={handleStartTimer}>
        <PlayIcon className="size-3.5" data-icon="inline-start" />
        Start Timer
      </Button>
    </div>
  );
}
