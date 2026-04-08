"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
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
  TerminalFieldWrap,
  TerminalTextareaWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";
import type { Task, Project } from "@/types";

interface TaskSheetProps {
  task: Task | null;
  projects: Project[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATUS_LABELS: Record<string, string> = {
  todo: "todo",
  in_progress: "in_progress",
  done: "done",
};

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

const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";
const destructiveBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-destructive transition-all hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50";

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
      <SheetContent
        side="right"
        showCloseButton={false}
        className="overflow-y-auto border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl sm:max-w-lg data-[side=right]:sm:max-w-lg"
      >
        <WindowChrome
          title="~/payshield/tasks/edit"
          tag={STATUS_LABELS[task.status] ?? task.status}
          tagTone={
            task.status === "in_progress"
              ? "primary"
              : task.status === "done"
                ? "tertiary"
                : "muted"
          }
        />

        {/* Title + meta */}
        <div className="space-y-3 border-b border-border/60 px-5 py-4">
          <SheetTitle className="sr-only">{task.title}</SheetTitle>
          <TerminalFieldWrap>
            <Input
              defaultValue={task.title}
              onBlur={(e) => {
                if (e.target.value !== task.title) save("title", e.target.value);
              }}
              className={cn(terminalInputClass, "h-10 w-full text-[13px]")}
            />
          </TerminalFieldWrap>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className={cn(pillBase, statusPillTone[task.status])}>
              {STATUS_LABELS[task.status] ?? task.status}
            </span>
            <span className={cn(pillBase, priorityPillTone[task.priority])}>
              {task.priority}
            </span>
            {projectName && (
              <span
                className={cn(
                  pillBase,
                  "border-border/60 bg-background/40 text-muted-foreground"
                )}
              >
                {projectName}
              </span>
            )}
            <Link
              href={`/tasks/${task.id}`}
              className="ml-auto font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/80 hover:text-primary"
            >
              $ open →
            </Link>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-5">
          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="01"
              name="description"
              htmlFor="ts-desc"
            />
            <TerminalTextareaWrap>
              <Textarea
                id="ts-desc"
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

          <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // details
          </p>

          {/* Status */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="02" name="status" htmlFor="ts-status" />
            <TerminalFieldWrap>
              <Select
                value={task.status}
                onValueChange={(v) => {
                  if (v) save("status", v);
                }}
              >
                <SelectTrigger
                  id="ts-status"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue>
                    {STATUS_LABELS[task.status] ?? task.status}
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

          {/* Priority */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="03"
              name="priority"
              htmlFor="ts-priority"
            />
            <TerminalFieldWrap>
              <Select
                value={task.priority}
                onValueChange={(v) => {
                  if (v) save("priority", v);
                }}
              >
                <SelectTrigger
                  id="ts-priority"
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

          {/* Project */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="04"
              name="project"
              htmlFor="ts-project"
            />
            <TerminalFieldWrap>
              <Select
                value={task.project_id}
                onValueChange={(v) => {
                  if (v) save("project_id", v);
                }}
              >
                <SelectTrigger
                  id="ts-project"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="select_project">
                    {projectName ?? "select_project"}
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

          {/* Due Date */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="05" name="due_date" htmlFor="ts-due" />
            <TerminalFieldWrap>
              <Input
                id="ts-due"
                type="date"
                defaultValue={task.due_date ?? ""}
                onChange={(e) => save("due_date", e.target.value || null)}
                className={cn(terminalInputClass, "w-full")}
              />
            </TerminalFieldWrap>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 border-t border-dashed border-border/50 pt-4">
            <button
              type="button"
              onClick={handleStartTimer}
              className={ghostBtnClass}
            >
              $ start_timer
              <span aria-hidden>→</span>
            </button>
            <div className="flex-1" />
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className={destructiveBtnClass}
            >
              $ {deleting ? "deleting..." : "delete"}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
