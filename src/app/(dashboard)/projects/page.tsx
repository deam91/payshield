import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProjectCard } from "@/components/projects/project-card";
import { PlusIcon, RectangleGroupIcon } from "@heroicons/react/24/outline";
import type { Project, Task, TimeEntry, Profile } from "@/types";
import { canCreateProject } from "@/lib/tier-limits";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;
  const statusFilter = params.status ?? "active";

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [projectsRes, tasksRes, timeRes, profileRes] = await Promise.all([
    statusFilter === "all"
      ? supabase
          .from("projects")
          .select("*, client:clients(*)")
          .order("created_at", { ascending: false })
      : supabase
          .from("projects")
          .select("*, client:clients(*)")
          .eq("status", statusFilter)
          .order("created_at", { ascending: false }),
    supabase.from("tasks").select("id, project_id, status"),
    supabase.from("time_entries").select("project_id, duration_minutes"),
    supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user!.id)
      .single(),
  ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const tasks = (tasksRes.data ?? []) as Pick<Task, "id" | "project_id" | "status">[];
  const timeEntries = (timeRes.data ?? []) as Pick<TimeEntry, "project_id" | "duration_minutes">[];
  const profile = profileRes.data as Pick<Profile, "subscription_tier"> | null;

  // Aggregate per project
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

  // Total project count for tier check (all statuses)
  const { count: totalProjectCount } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });

  const tier = profile?.subscription_tier ?? "free";
  const canCreate = canCreateProject(tier, totalProjectCount ?? 0);

  const statuses = ["active", "completed", "archived", "all"] as const;

  return (
    <div className="space-y-6">
      <RealtimeRefresher tables={["tasks", "time_entries"]} />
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
            className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-container/90 transition-colors"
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
              className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-container/90 transition-colors"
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
