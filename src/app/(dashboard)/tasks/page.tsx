import { createClient } from "@/lib/supabase/server";
import { TaskList } from "@/components/tasks/task-list";
import { TaskProjectSelector } from "@/components/tasks/task-project-selector";
import type { Project, Task } from "@/types";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;

  const { data: projectsData } = await supabase
    .from("projects")
    .select("*")
    .order("name");

  const projects = (projectsData ?? []) as Project[];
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
        <p className="text-sm text-muted-foreground">
          Manage project tasks and track progress
        </p>
      </div>

      <TaskProjectSelector
        projects={projects}
        selectedProjectId={selectedProjectId}
      />

      {selectedProjectId ? (
        <TaskList tasks={tasks} projectId={selectedProjectId} />
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Create a project first to start adding tasks.
        </p>
      )}
    </div>
  );
}
