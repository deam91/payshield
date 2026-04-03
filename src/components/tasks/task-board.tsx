"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { slideInRight, staggerContainer, noMotionContainer } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { SortableTaskCard, TaskBoardCard } from "./task-board-card";
import type { Task } from "@/types";

const columns = [
  { key: "todo" as const, label: "To Do", color: "text-muted-foreground" },
  { key: "in_progress" as const, label: "In Progress", color: "text-primary" },
  { key: "done" as const, label: "Done", color: "text-tertiary" },
];

interface TaskBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onTaskMove?: (taskId: string, newStatus: string) => void;
}

export function TaskBoard({ tasks, onTaskClick, onTaskMove }: TaskBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const { prefersReduced } = useReducedMotion();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over || !onTaskMove) return;

    // Check if dropped directly onto a column
    const columnKey = columns.find((col) => col.key === over.id)?.key;
    if (columnKey) {
      if (columnKey !== tasks.find((t) => t.id === active.id)?.status) {
        onTaskMove(String(active.id), columnKey);
      }
      return;
    }

    // Dropped onto another task — find that task's column
    const targetTask = tasks.find((t) => t.id === over.id);
    if (targetTask) {
      const sourceTask = tasks.find((t) => t.id === active.id);
      if (targetTask.status !== sourceTask?.status) {
        onTaskMove(String(active.id), targetTask.status);
      }
    }
  }

  const containerVariants = prefersReduced ? noMotionContainer : staggerContainer;
  const itemVariants = prefersReduced
    ? { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0 } } }
    : slideInRight;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <motion.div
        className="grid grid-cols-3 gap-4 min-h-[400px]"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          const taskIds = colTasks.map((t) => t.id);

          return (
            <motion.div
              key={col.key}
              variants={itemVariants}
              className="bg-surface-low rounded-xl border p-3 flex flex-col"
              id={col.key}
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
              <SortableContext
                items={taskIds}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-2 flex-1">
                  {colTasks.map((task) => (
                    <SortableTaskCard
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
              </SortableContext>
            </motion.div>
          );
        })}
      </motion.div>

      <DragOverlay>
        {activeTask ? (
          <TaskBoardCard
            task={activeTask}
            onClick={() => {}}
            isDragOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
