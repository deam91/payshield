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
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { canCreateProject } from "@/lib/tier-limits";

interface ProjectsPageClientProps {
  userId: string;
}

const STATUSES = ["active", "completed", "archived", "all"] as const;

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground";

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
  const activeCount = projects.filter((p) => p.status === "active").length;
  const hasActive = activeCount > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          //{" "}
          {projects.length === 0
            ? `no ${statusFilter} projects · draft your first`
            : `${projects.length} ${projects.length === 1 ? "project" : "projects"} · ${activeCount} active`}
        </p>
        {canCreate ? (
          <Link href="/projects/new" className={primaryBtnClass}>
            $ new_project
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        ) : (
          <Link href="/upgrade?from=project_limit" className={ghostBtnClass}>
            $ upgrade_for_more
          </Link>
        )}
      </div>

      {/* Tab filter */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {STATUSES.map((s) => {
          const selected = statusFilter === s;
          const href = s === "active" ? "/projects" : `/projects?status=${s}`;
          return (
            <Link
              key={s}
              href={href}
              className={`shrink-0 rounded-md border px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-all ${
                selected
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border/60 bg-background/40 text-muted-foreground hover:border-border hover:text-foreground"
              }`}
            >
              $ {s}
            </Link>
          );
        })}
      </div>

      {/* Body */}
      <TerminalCard>
        <WindowChrome
          title="~/payshield/projects"
          tag={projects.length > 0 ? `${projects.length}` : "empty"}
          tagTone={projects.length > 0 ? "primary" : "muted"}
          live={hasActive}
        />
        {projects.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
              $ no_{statusFilter}_projects
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // {statusFilter === "active"
                ? "create your first project to start tracking time and tasks"
                : `no ${statusFilter} projects yet`}
            </p>
            {statusFilter === "active" && canCreate && (
              <Link href="/projects/new" className={`${primaryBtnClass} mt-3`}>
                $ new_project
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, i) => {
              const taskAgg = tasksByProject.get(project.id) ?? {
                done: 0,
                total: 0,
              };
              const hours = hoursByProject.get(project.id) ?? 0;

              return (
                <ProjectCard
                  key={project.id}
                  project={project}
                  index={i}
                  tasksDone={taskAgg.done}
                  tasksTotal={taskAgg.total}
                  totalHours={hours}
                />
              );
            })}
          </div>
        )}
      </TerminalCard>
    </div>
  );
}
