"use client";

import { useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { CheckCircleIcon, ArrowUturnLeftIcon, ArchiveBoxIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import type { Project } from "@/types";

interface ProjectStatusActionsProps {
  project: Project;
}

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

  return (
    <div className="flex items-center gap-2">
      {project.status === "active" && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => updateStatus("completed")}
            disabled={isPending}
          >
            {isPending ? (
              <ArrowPathIcon className="size-3.5 animate-spin" data-icon="inline-start" />
            ) : (
              <CheckCircleIcon className="size-3.5" data-icon="inline-start" />
            )}
            Mark Complete
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => updateStatus("archived")}
            disabled={isPending}
          >
            <ArchiveBoxIcon className="size-3.5" data-icon="inline-start" />
            Archive
          </Button>
        </>
      )}
      {project.status === "completed" && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => updateStatus("active")}
            disabled={isPending}
          >
            {isPending ? (
              <ArrowPathIcon className="size-3.5 animate-spin" data-icon="inline-start" />
            ) : (
              <ArrowUturnLeftIcon className="size-3.5" data-icon="inline-start" />
            )}
            Reactivate
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => updateStatus("archived")}
            disabled={isPending}
          >
            <ArchiveBoxIcon className="size-3.5" data-icon="inline-start" />
            Archive
          </Button>
        </>
      )}
      {project.status === "archived" && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => updateStatus("active")}
          disabled={isPending}
        >
          {isPending ? (
            <ArrowPathIcon className="size-3.5 animate-spin" data-icon="inline-start" />
          ) : (
            <ArrowUturnLeftIcon className="size-3.5" data-icon="inline-start" />
          )}
          Reactivate
        </Button>
      )}
    </div>
  );
}
