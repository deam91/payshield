"use client";

import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TerminalFieldWrap,
  terminalSelectTriggerClass,
} from "@/components/shared/terminal";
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

function loadFiltersImpl(): TaskFiltersState {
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

export { loadFiltersImpl as loadFilters };

const toggleBtnBase =
  "rounded-sm px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-colors";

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
    <div className="flex flex-wrap items-center gap-2">
      {/* View toggle */}
      <div className="flex gap-1 rounded-md border border-border/60 bg-background/60 p-1">
        <button
          type="button"
          onClick={() => {
            onViewChange("board");
            saveView("board");
          }}
          className={cn(
            toggleBtnBase,
            view === "board"
              ? "border border-primary/40 bg-primary/15 text-primary"
              : "border border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          $ board
        </button>
        <button
          type="button"
          onClick={() => {
            onViewChange("list");
            saveView("list");
          }}
          className={cn(
            toggleBtnBase,
            view === "list"
              ? "border border-primary/40 bg-primary/15 text-primary"
              : "border border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          $ list
        </button>
      </div>

      <span className="font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground/40">
        ·
      </span>

      {/* Project filter */}
      <TerminalFieldWrap className="w-44">
        <Select
          value={filters.projectId}
          onValueChange={(v) => update({ projectId: v ?? "" })}
        >
          <SelectTrigger
            className={cn(terminalSelectTriggerClass, "h-8 w-full")}
          >
            <SelectValue placeholder="all_projects">
              {filters.projectId
                ? projects.find((p) => p.id === filters.projectId)?.name
                : "all_projects"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">all_projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TerminalFieldWrap>

      {/* Priority filter */}
      <TerminalFieldWrap className="w-40">
        <Select
          value={filters.priority}
          onValueChange={(v) => update({ priority: v ?? "" })}
        >
          <SelectTrigger
            className={cn(terminalSelectTriggerClass, "h-8 w-full")}
          >
            <SelectValue placeholder="all_priorities">
              {filters.priority
                ? { high: "high", medium: "medium", low: "low" }[filters.priority]
                : "all_priorities"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">all_priorities</SelectItem>
            <SelectItem value="high">high</SelectItem>
            <SelectItem value="medium">medium</SelectItem>
            <SelectItem value="low">low</SelectItem>
          </SelectContent>
        </Select>
      </TerminalFieldWrap>
    </div>
  );
}
