"use client";

import { useState } from "react";
import { formatDate } from "@/lib/utils";
import type { Task } from "@/types";

const priorityDots: Record<string, string> = {
  high: "bg-destructive",
  medium: "bg-amber-500",
  low: "bg-tertiary",
};

const groups = [
  {
    key: "todo" as const,
    label: "todo",
    dotColor: "bg-muted-foreground/60",
    live: false,
  },
  {
    key: "in_progress" as const,
    label: "in_progress",
    dotColor: "bg-primary",
    live: true,
  },
  {
    key: "done" as const,
    label: "done",
    dotColor: "bg-tertiary",
    live: false,
  },
];

interface TaskGroupedListProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

export function TaskGroupedList({ tasks, onTaskClick }: TaskGroupedListProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  function toggleGroup(key: string) {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="flex flex-col gap-4 font-[family-name:var(--font-tech-mono)]">
      {groups.map((group, i) => {
        const groupTasks = tasks.filter((t) => t.status === group.key);
        const isCollapsed = collapsed[group.key];
        const rowIndex = String(i + 1).padStart(2, "0");

        return (
          <div key={group.key}>
            <button
              type="button"
              onClick={() => toggleGroup(group.key)}
              className="flex w-full items-center gap-2 border-b border-dashed border-border/40 px-1 py-2 text-[10px] uppercase tracking-widest transition-colors hover:bg-background/30"
            >
              <span className="w-3 text-primary/60">
                {isCollapsed ? "▸" : "▾"}
              </span>
              <span className="text-primary/60">[#{rowIndex}]</span>
              <span className="relative flex size-1.5">
                {group.live && (
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 opacity-75" />
                )}
                <span
                  className={`relative inline-flex size-1.5 rounded-full ${group.dotColor}`}
                />
              </span>
              <span className="text-foreground/90">{group.label}</span>
              <span className="tabular-nums text-muted-foreground/70">
                {groupTasks.length}
              </span>
            </button>

            {!isCollapsed && (
              <div className="mt-2 flex flex-col gap-1.5">
                {groupTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onTaskClick(task)}
                    className="flex w-full items-center gap-3 rounded-md border border-border/60 bg-background/30 px-3 py-2 text-left text-[10px] uppercase tracking-widest transition-colors hover:border-border hover:bg-background/50"
                  >
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${priorityDots[task.priority]}`}
                      title={`priority: ${task.priority}`}
                    />
                    <span
                      className={`flex-1 truncate text-[11px] tracking-wider ${
                        group.key === "done"
                          ? "text-muted-foreground/60 line-through"
                          : "text-foreground/90"
                      }`}
                    >
                      {task.title}
                    </span>
                    {task.project && (
                      <span className="hidden shrink-0 truncate text-[9px] text-muted-foreground/70 sm:inline">
                        {task.project.name}
                      </span>
                    )}
                    {task.due_date && (
                      <span className="shrink-0 tabular-nums text-[9px] text-muted-foreground/70">
                        {formatDate(task.due_date)}
                      </span>
                    )}
                  </button>
                ))}
                {groupTasks.length === 0 && (
                  <p className="py-3 text-center text-[9px] uppercase tracking-widest text-muted-foreground/50">
                    // no_tasks
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
