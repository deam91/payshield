"use client";

import { CSS } from "@dnd-kit/utilities";
import { useSortable } from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { formatDate } from "@/lib/utils";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Task } from "@/types";

const priorityBorders: Record<string, string> = {
  high: "border-l-destructive",
  medium: "border-l-amber-500",
  low: "border-l-tertiary",
};

export interface TaskBoardCardProps {
  task: Task;
  onClick: () => void;
  isDragOverlay?: boolean;
}

export function TaskBoardCard({
  task,
  onClick,
  isDragOverlay,
}: TaskBoardCardProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      layout={!prefersReduced}
      whileHover={!prefersReduced ? { y: -2 } : undefined}
      whileTap={!prefersReduced ? { scale: 0.98 } : undefined}
      className={`w-full text-left bg-card rounded-lg border p-3 border-l-[3px] ${
        priorityBorders[task.priority]
      } hover:bg-accent/50 transition-colors ${
        isDragOverlay
          ? "shadow-xl scale-[1.03] rotate-[2deg] cursor-grabbing"
          : ""
      }`}
    >
      <p className="text-sm font-medium text-foreground leading-snug">
        {task.title}
      </p>
      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground">
        {task.project && <span>{task.project.name}</span>}
        {task.project && task.due_date && <span>&middot;</span>}
        {task.due_date && <span>{formatDate(task.due_date)}</span>}
      </div>
    </motion.button>
  );
}

export function SortableTaskCard({
  task,
  onClick,
}: Omit<TaskBoardCardProps, "isDragOverlay">) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskBoardCard task={task} onClick={onClick} />
    </div>
  );
}
