"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PlayIcon, CalendarIcon } from "@heroicons/react/24/outline";
import { formatDate } from "@/lib/utils";
import type { Task } from "@/types";

const statusOrder = ["todo", "in_progress", "done"] as const;
const statusLabels: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};
const statusVariants: Record<string, "secondary" | "default" | "outline"> = {
  todo: "secondary",
  in_progress: "default",
  done: "outline",
};
const priorityColors: Record<string, string> = {
  high: "bg-destructive",
  medium: "bg-amber-500",
  low: "bg-tertiary",
};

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
    const currentIndex = statusOrder.indexOf(task.status);
    const nextStatus = statusOrder[(currentIndex + 1) % statusOrder.length];

    await supabase
      .from("tasks")
      .update({ status: nextStatus })
      .eq("id", task.id);
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
  }

  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        {/* Priority dot */}
        <span
          className={`size-2.5 shrink-0 rounded-full ${priorityColors[task.priority]}`}
          title={`${task.priority} priority`}
        />

        {/* Title */}
        <Link
          href={`/tasks?project=${task.project_id}`}
          className="flex-1 font-medium text-foreground hover:text-primary transition-colors"
        >
          {task.title}
        </Link>

        {/* Due date */}
        {task.due_date && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarIcon className="size-3" />
            {formatDate(task.due_date)}
          </span>
        )}

        {/* Status badge (clickable to cycle) */}
        <button onClick={cycleStatus} type="button">
          <Badge variant={statusVariants[task.status]}>
            {statusLabels[task.status]}
          </Badge>
        </button>

        {/* Start Timer */}
        {task.status !== "done" && onStartTimer && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onStartTimer(task.project_id)}
            title="Start timer for this task"
          >
            <PlayIcon className="size-3" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
