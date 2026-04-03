"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchProjects,
  fetchAllTasksSummary,
  fetchAllTimeEntriesSummary,
  fetchCurrentProfile,
  fetchProjectCount,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { ProjectCard } from "@/components/projects/project-card";
import { PlusIcon, RectangleGroupIcon } from "@heroicons/react/24/outline";
import { canCreateProject } from "@/lib/tier-limits";

interface ProjectsPageClientProps {
  userId: string;
}

const statuses = ["active", "completed", "archived", "all"] as const;

export function ProjectsPageClient({ userId }: ProjectsPageClientProps) {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("status") ?? "active";

  const { data: projects = [] } = useQuery({
    queryKey: queryKeys.projects.list(statusFilter),
    queryFn: () => fetchProjects(supabase, statusFilter),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: queryKeys.tasks.list(),
    queryFn: () => fetchAllTasksSummary(supabase),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: ["time_entries", "summary"],
    queryFn: () => fetchAllTimeEntriesSummary(supabase),
  });

  const { data: profile = null } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  const { data: totalProjectCount = 0 } = useQuery({
    queryKey: queryKeys.projects.count(),
    queryFn: () => fetchProjectCount(supabase),
  });

  useRealtimeInvalidation(["projects", "tasks", "time_entries"]);

  const { tasksByProject, hoursByProject } = useMemo(() => {
    const tasksByProject = new Map<string, { done: number; total: number }>();
    for (const t of tasks) {
      const entry = tasksByProject.get(t.project_id) ?? { done: 0, total: 0 };
      entry.total++;
      if (t.status === "done") entry.done++;
      tasksByProject.set(t.project_id, entry);
    }

    const hoursByProject = new Map<string, number>();
    for (const e of timeEntries) {
      hoursByProject.set(
        e.project_id,
        (hoursByProject.get(e.project_id) ?? 0) + (e.duration_minutes ?? 0) / 60
      );
    }

    return { tasksByProject, hoursByProject };
  }, [tasks, timeEntries]);

  const tier = profile?.subscription_tier ?? "free";
  const canCreate = canCreateProject(tier, totalProjectCount);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">
            Manage your projects, tasks, and time
          </p>
        </div>
        {canCreate ? (
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-on-primary-container hover:bg-primary-container/90 transition-colors"
          >
            <PlusIcon className="size-4" />
            New Project
          </Link>
        ) : (
          <Link
            href="/upgrade"
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent transition-colors"
          >
            Upgrade for more projects
          </Link>
        )}
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 rounded-lg bg-card p-1">
        {statuses.map((s) => (
          <Link
            key={s}
            href={s === "active" ? "/projects" : `/projects?status=${s}`}
            className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
              statusFilter === s
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {s}
          </Link>
        ))}
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <RectangleGroupIcon className="size-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-4">
            {statusFilter === "active"
              ? "No active projects. Create your first project to start tracking time and tasks."
              : `No ${statusFilter} projects.`}
          </p>
          {statusFilter === "active" && canCreate && (
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-on-primary-container hover:bg-primary-container/90 transition-colors"
            >
              <PlusIcon className="size-4" />
              Create Project
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const taskAgg = tasksByProject.get(project.id) ?? {
              done: 0,
              total: 0,
            };
            const hours = hoursByProject.get(project.id) ?? 0;

            return (
              <ProjectCard
                key={project.id}
                project={project}
                tasksDone={taskAgg.done}
                tasksTotal={taskAgg.total}
                totalHours={hours}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
