"use client";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { noMotionContainer, slideInRight, staggerContainer } from "@/lib/motion";
import type { Task } from "@/types";
import type {
    DragEndEvent,
    DragOverEvent,
    DragStartEvent,
} from "@dnd-kit/core";
import {
    closestCorners,
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    useDroppable,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { useState } from "react";
import {
    DropPlaceholder,
    SortableTaskCard,
    TaskBoardCard,
} from "./task-board-card";

const columns = [
  {
    key: "todo" as const,
    label: "todo",
    dot: "bg-muted-foreground/60",
    live: false,
  },
  {
    key: "in_progress" as const,
    label: "in_progress",
    dot: "bg-primary",
    live: true,
  },
  {
    key: "done" as const,
    label: "done",
    dot: "bg-tertiary",
    live: false,
  },
];

interface TaskBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onTaskMove?: (taskId: string, newStatus: string) => void;
}

interface BoardColumnProps {
  col: (typeof columns)[number];
  index: number;
  colTasks: Task[];
  showCrossColumnPlaceholder: boolean;
  onTaskClick: (task: Task) => void;
  itemVariants: ReturnType<typeof Object> | unknown;
}

function BoardColumn({
  col,
  index,
  colTasks,
  showCrossColumnPlaceholder,
  onTaskClick,
  itemVariants,
}: BoardColumnProps) {
  const taskIds = colTasks.map((t) => t.id);
  const rowIndex = String(index + 1).padStart(2, "0");
  const { setNodeRef, isOver } = useDroppable({ id: col.key });

  return (
    <motion.div
      variants={itemVariants as never}
      ref={setNodeRef}
      className={`flex flex-col rounded-md border bg-background/30 p-3 font-[family-name:var(--font-tech-mono)] transition-colors ${
        isOver ? "border-primary/40 bg-primary/[0.03]" : "border-border/60"
      }`}
    >
      {/* Column header */}
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-border/40 pb-2 text-[10px] uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <span className="text-primary/60">[#{rowIndex}]</span>
          <span className="relative flex size-1.5">
            {col.live && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 opacity-75" />
            )}
            <span
              className={`relative inline-flex size-1.5 rounded-full ${col.dot}`}
            />
          </span>
          <span className="text-foreground/90">{col.label}</span>
        </div>
        <span className="tabular-nums text-muted-foreground/70">
          {colTasks.length}
        </span>
      </div>

      <SortableContext
        items={taskIds}
        strategy={verticalListSortingStrategy}
      >
        <div className="mt-2 flex flex-1 flex-col gap-2">
          {colTasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
            />
          ))}
          {showCrossColumnPlaceholder && <DropPlaceholder />}
          {colTasks.length === 0 && !showCrossColumnPlaceholder && (
            <p className="py-8 text-center text-[9px] uppercase tracking-widest text-muted-foreground/50">
              // no_tasks
            </p>
          )}
        </div>
      </SortableContext>
    </motion.div>
  );
}

export function TaskBoard({ tasks, onTaskClick, onTaskMove }: TaskBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);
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

  function handleDragOver(event: DragOverEvent) {
    const { over } = event;
    if (!over) {
      setOverColumn(null);
      return;
    }
    const overId = String(over.id);
    const directColumn = columns.find((c) => c.key === overId)?.key;
    if (directColumn) {
      setOverColumn(directColumn);
      return;
    }
    const targetTask = tasks.find((t) => t.id === overId);
    setOverColumn(targetTask?.status ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);
    setOverColumn(null);

    if (!over || !onTaskMove) return;

    // Check if dropped directly onto a column
    const columnKey = columns.find((col) => col.key === over.id)?.key;
    if (columnKey) {
      if (columnKey !== tasks.find((t) => t.id === active.id)?.status) {
        onTaskMove(String(active.id), columnKey);
      }
      return;
    }

    // Dropped onto another task - find that task's column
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
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveTask(null);
        setOverColumn(null);
      }}
    >
      <motion.div
        className="grid min-h-[400px] grid-cols-1 gap-3 sm:grid-cols-3"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {columns.map((col, i) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          const showCrossColumnPlaceholder =
            !!activeTask &&
            overColumn === col.key &&
            activeTask.status !== col.key;

          return (
            <BoardColumn
              key={col.key}
              col={col}
              index={i}
              colTasks={colTasks}
              showCrossColumnPlaceholder={showCrossColumnPlaceholder}
              onTaskClick={onTaskClick}
              itemVariants={itemVariants}
            />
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
