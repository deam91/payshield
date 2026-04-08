"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchTaskDetail,
  fetchProjectNames,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  NumberedFieldLabel,
  TerminalCard,
  TerminalFieldWrap,
  TerminalTextareaWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";

interface TaskDetailClientProps {
  id: string;
  userId: string;
}

const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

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
    <TerminalCard>
      <WindowChrome
        title="~/payshield/tasks/edit"
        tag="form"
        tagTone="primary"
      />
      <div className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="01" name="status" htmlFor="td-status" />
            <TerminalFieldWrap>
              <Select
                value={task.status}
                onValueChange={(v) => {
                  if (v) save("status", v);
                }}
              >
                <SelectTrigger
                  id="td-status"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue>
                    {{ todo: "todo", in_progress: "in_progress", done: "done" }[task.status] ?? task.status}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">todo</SelectItem>
                  <SelectItem value="in_progress">in_progress</SelectItem>
                  <SelectItem value="done">done</SelectItem>
                </SelectContent>
              </Select>
            </TerminalFieldWrap>
          </div>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="02"
              name="priority"
              htmlFor="td-priority"
            />
            <TerminalFieldWrap>
              <Select
                value={task.priority}
                onValueChange={(v) => {
                  if (v) save("priority", v);
                }}
              >
                <SelectTrigger
                  id="td-priority"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue>{task.priority}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">high</SelectItem>
                  <SelectItem value="medium">medium</SelectItem>
                  <SelectItem value="low">low</SelectItem>
                </SelectContent>
              </Select>
            </TerminalFieldWrap>
          </div>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="03"
              name="project"
              htmlFor="td-project"
            />
            <TerminalFieldWrap>
              <Select
                value={task.project_id}
                onValueChange={(v) => {
                  if (v) save("project_id", v);
                }}
              >
                <SelectTrigger
                  id="td-project"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="select_project">
                    {task.project_id
                      ? projects.find((p) => p.id === task.project_id)?.name
                      : undefined}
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
            </TerminalFieldWrap>
          </div>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="04" name="due_date" htmlFor="td-due" />
            <TerminalFieldWrap>
              <Input
                id="td-due"
                type="date"
                defaultValue={task.due_date ?? ""}
                onChange={(e) => save("due_date", e.target.value || null)}
                className={cn(terminalInputClass, "w-full")}
              />
            </TerminalFieldWrap>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel
            index="05"
            name="description"
            htmlFor="td-desc"
          />
          <TerminalTextareaWrap>
            <Textarea
              id="td-desc"
              defaultValue={task.description ?? ""}
              placeholder="add_description..."
              rows={5}
              className={cn(terminalTextareaClass, "w-full")}
              onBlur={(e) => {
                const val = e.target.value || null;
                if (val !== task.description) save("description", val);
              }}
            />
          </TerminalTextareaWrap>
        </div>

        <div className="flex items-center gap-2 border-t border-dashed border-border/50 pt-4">
          <button
            type="button"
            onClick={handleStartTimer}
            className={ghostBtnClass}
          >
            $ start_timer
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </TerminalCard>
  );
}
