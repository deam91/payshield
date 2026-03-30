"use client";

import { TaskBoardCard } from "./task-board-card";
import type { Task } from "@/types";

const columns = [
  { key: "todo" as const, label: "To Do", color: "text-muted-foreground" },
  { key: "in_progress" as const, label: "In Progress", color: "text-primary" },
  { key: "done" as const, label: "Done", color: "text-tertiary" },
];

interface TaskBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

export function TaskBoard({ tasks, onTaskClick }: TaskBoardProps) {
  return (
    <div className="grid grid-cols-3 gap-4 min-h-[400px]">
      {columns.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.key);
        return (
          <div
            key={col.key}
            className="bg-surface-low rounded-xl p-3 flex flex-col"
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`text-xs font-bold uppercase tracking-widest ${col.color}`}
              >
                {col.label}
              </span>
              <span className="text-[10px] bg-surface-highest text-muted-foreground px-2 py-0.5 rounded-full">
                {colTasks.length}
              </span>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              {colTasks.map((task) => (
                <TaskBoardCard
                  key={task.id}
                  task={task}
                  onClick={() => onTaskClick(task)}
                />
              ))}
              {colTasks.length === 0 && (
                <p className="text-xs text-muted-foreground/50 text-center py-8">
                  No tasks
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
