"use client";

import { formatDate } from "@/lib/utils";
import type { Task } from "@/types";

const priorityBorders: Record<string, string> = {
  high: "border-l-destructive",
  medium: "border-l-amber-500",
  low: "border-l-tertiary",
};

interface TaskBoardCardProps {
  task: Task;
  onClick: () => void;
}

export function TaskBoardCard({ task, onClick }: TaskBoardCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left bg-card rounded-lg p-3 border-l-[3px] ${priorityBorders[task.priority]} hover:bg-accent/50 transition-colors`}
    >
      <p className="text-sm font-medium text-foreground leading-snug">
        {task.title}
      </p>
      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground">
        {task.project && <span>{task.project.name}</span>}
        {task.project && task.due_date && <span>&middot;</span>}
        {task.due_date && <span>{formatDate(task.due_date)}</span>}
      </div>
    </button>
  );
}
