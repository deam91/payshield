"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import type { Task } from "@/types";

const priorityDots: Record<string, string> = {
  high: "bg-destructive",
  medium: "bg-amber-500",
  low: "bg-tertiary",
};

const groups = [
  { key: "todo" as const, label: "To Do", dotColor: "bg-muted-foreground" },
  { key: "in_progress" as const, label: "In Progress", dotColor: "bg-primary" },
  { key: "done" as const, label: "Done", dotColor: "bg-tertiary" },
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
    <div className="space-y-4">
      {groups.map((group) => {
        const groupTasks = tasks.filter((t) => t.status === group.key);
        const isCollapsed = collapsed[group.key];

        return (
          <div key={group.key}>
            <button
              type="button"
              onClick={() => toggleGroup(group.key)}
              className="flex items-center gap-2 w-full py-2 border-b border-white/5 mb-2 hover:bg-white/5 rounded-md px-2 transition-colors"
            >
              {isCollapsed ? (
                <ChevronRightIcon className="size-3.5 text-muted-foreground" />
              ) : (
                <ChevronDownIcon className="size-3.5 text-muted-foreground" />
              )}
              <span
                className={`size-2 rounded-full ${group.dotColor}`}
              />
              <span className="text-sm font-semibold">{group.label}</span>
              <span className="text-xs text-muted-foreground">
                {groupTasks.length}
              </span>
            </button>

            {!isCollapsed && (
              <div className="space-y-1">
                {groupTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onTaskClick(task)}
                    className="flex items-center gap-3 w-full px-4 py-2.5 bg-surface-low rounded-lg hover:bg-white/5 transition-colors text-left"
                  >
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${priorityDots[task.priority]}`}
                    />
                    <span
                      className={`flex-1 text-sm font-medium ${
                        group.key === "done"
                          ? "line-through text-muted-foreground/60"
                          : "text-foreground"
                      }`}
                    >
                      {task.title}
                    </span>
                    {task.project && (
                      <span className="text-xs text-muted-foreground">
                        {task.project.name}
                      </span>
                    )}
                    {task.due_date && (
                      <span className="text-xs text-muted-foreground">
                        {formatDate(task.due_date)}
                      </span>
                    )}
                  </button>
                ))}
                {groupTasks.length === 0 && (
                  <p className="text-xs text-muted-foreground/50 text-center py-4">
                    No tasks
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
