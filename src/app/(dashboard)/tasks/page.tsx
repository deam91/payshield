import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TaskList } from "@/components/tasks/task-list";
import { TaskProjectSelector } from "@/components/tasks/task-project-selector";
import { ProjectQuickCreate } from "@/components/projects/project-quick-create";
import { FolderKanban } from "lucide-react";
import type { Project, Task, Client, Profile } from "@/types";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [projectsRes, clientsRes, profileRes] = await Promise.all([
    supabase.from("projects").select("*").order("name"),
    supabase.from("clients").select("id, name").order("name"),
    supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user!.id)
      .single(),
  ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const clients = (clientsRes.data ?? []) as Client[];
  const profile = profileRes.data as Pick<Profile, "subscription_tier"> | null;
  const tier = profile?.subscription_tier ?? "free";
  const selectedProjectId = params.project || projects[0]?.id || "";

  let tasks: Task[] = [];
  if (selectedProjectId) {
    const { data } = await supabase
      .from("tasks")
      .select("*")
      .eq("project_id", selectedProjectId)
      .order("created_at", { ascending: false });
    tasks = (data ?? []) as Task[];
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            Manage project tasks and track progress
          </p>
        </div>
        <ProjectQuickCreate
          clients={clients}
          tier={tier}
          projectCount={projects.length}
        />
      </div>

      {projects.length > 0 ? (
        <>
          <TaskProjectSelector
            projects={projects}
            selectedProjectId={selectedProjectId}
          />
          {selectedProjectId ? (
            <TaskList tasks={tasks} projectId={selectedProjectId} />
          ) : (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Select a project to view tasks.
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <FolderKanban className="size-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-4">
            Create a project first to start adding tasks.
          </p>
          <Link
            href="/projects/new"
            className="text-sm text-primary font-medium hover:underline"
          >
            Go to Projects
          </Link>
        </div>
      )}
    </div>
  );
}
