"use client";

import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Project } from "@/types";

const STORAGE_KEY = "payshield_tasks_filters";
const VIEW_KEY = "payshield_tasks_view";

export interface TaskFiltersState {
  projectId: string;
  status: string;
  priority: string;
}

interface TaskFiltersProps {
  projects: Project[];
  filters: TaskFiltersState;
  onFiltersChange: (filters: TaskFiltersState) => void;
  view: "board" | "list";
  onViewChange: (view: "board" | "list") => void;
}

function loadFilters(): TaskFiltersState {
  if (typeof window === "undefined") return { projectId: "", status: "", priority: "" };
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return { projectId: "", status: "", priority: "" };
}

function saveFilters(filters: TaskFiltersState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
}

export function loadView(): "board" | "list" {
  if (typeof window === "undefined") return "board";
  return (localStorage.getItem(VIEW_KEY) as "board" | "list") ?? "board";
}

export function saveView(view: "board" | "list") {
  localStorage.setItem(VIEW_KEY, view);
}

export { loadFilters };

export function TaskFilters({
  projects,
  filters,
  onFiltersChange,
  view,
  onViewChange,
}: TaskFiltersProps) {
  function update(patch: Partial<TaskFiltersState>) {
    const next = { ...filters, ...patch };
    onFiltersChange(next);
    saveFilters(next);
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* View toggle */}
      <div className="flex gap-1 bg-card rounded-lg p-1">
        <button
          onClick={() => {
            onViewChange("board");
            saveView("board");
          }}
          className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
            view === "board"
              ? "bg-accent text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Board
        </button>
        <button
          onClick={() => {
            onViewChange("list");
            saveView("list");
          }}
          className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
            view === "list"
              ? "bg-accent text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          List
        </button>
      </div>

      <div className="h-4 w-px bg-border" />

      {/* Project filter */}
      <Select
        value={filters.projectId}
        onValueChange={(v) => update({ projectId: v ?? "" })}
      >
        <SelectTrigger className="w-44 h-8 text-xs">
          <SelectValue placeholder="All Projects">
            {(value: string) => value ? projects.find((p) => p.id === value)?.name ?? value : null}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">All Projects</SelectItem>
          {projects.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Priority filter */}
      <Select
        value={filters.priority}
        onValueChange={(v) => update({ priority: v ?? "" })}
      >
        <SelectTrigger className="w-36 h-8 text-xs">
          <SelectValue placeholder="All Priorities">
            {(value: string) => value ? ({ high: "High", medium: "Medium", low: "Low" })[value] ?? value : null}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">All Priorities</SelectItem>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
