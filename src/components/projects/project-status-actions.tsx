"use client";

import { useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import type { Project } from "@/types";

interface ProjectStatusActionsProps {
  project: Project;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

export function ProjectStatusActions({ project }: ProjectStatusActionsProps) {
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  function updateStatus(newStatus: "active" | "completed" | "archived") {
    startTransition(async () => {
      await supabase
        .from("projects")
        .update({ status: newStatus })
        .eq("id", project.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
    });
  }

  const pendingLabel = "$ updating...";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {project.status === "active" && (
        <>
          <button
            type="button"
            onClick={() => updateStatus("completed")}
            disabled={isPending}
            className={ghostBtnClass}
          >
            {isPending ? pendingLabel : "$ mark_complete"}
          </button>
          <button
            type="button"
            onClick={() => updateStatus("archived")}
            disabled={isPending}
            className={ghostBtnClass}
          >
            {isPending ? pendingLabel : "$ archive"}
          </button>
        </>
      )}
      {project.status === "completed" && (
        <>
          <button
            type="button"
            onClick={() => updateStatus("active")}
            disabled={isPending}
            className={primaryBtnClass}
          >
            {isPending ? pendingLabel : "$ reactivate"}
          </button>
          <button
            type="button"
            onClick={() => updateStatus("archived")}
            disabled={isPending}
            className={ghostBtnClass}
          >
            {isPending ? pendingLabel : "$ archive"}
          </button>
        </>
      )}
      {project.status === "archived" && (
        <button
          type="button"
          onClick={() => updateStatus("active")}
          disabled={isPending}
          className={primaryBtnClass}
        >
          {isPending ? pendingLabel : "$ reactivate"}
        </button>
      )}
    </div>
  );
}
