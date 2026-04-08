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
      className={`w-full text-left rounded-md border border-l-2 border-border/60 bg-background/40 p-2.5 font-[family-name:var(--font-tech-mono)] transition-colors hover:border-border hover:bg-background/60 ${
        priorityBorders[task.priority]
      } ${
        isDragOverlay
          ? "rotate-[2deg] scale-[1.03] border-primary/40 bg-primary/[0.04] shadow-xl cursor-grabbing"
          : ""
      }`}
    >
      <p className="text-[11px] uppercase tracking-wider text-foreground/90 leading-snug">
        {task.title}
      </p>
      {(task.project || task.due_date) && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-muted-foreground/70">
          {task.project && <span className="truncate">{task.project.name}</span>}
          {task.project && task.due_date && (
            <span className="text-muted-foreground/40">·</span>
          )}
          {task.due_date && <span>{formatDate(task.due_date)}</span>}
        </div>
      )}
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
  };

  if (isDragging) {
    return (
      <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
        <DropPlaceholder />
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskBoardCard task={task} onClick={onClick} />
    </div>
  );
}

export function DropPlaceholder() {
  return (
    <div className="flex h-[58px] w-full items-center justify-center rounded-md border border-dashed border-primary/50 bg-primary/[0.04] font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/60">
      // drop_here
    </div>
  );
}
