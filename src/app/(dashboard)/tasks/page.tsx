import { createClient } from "@/lib/supabase/server";
import { TasksPageClient } from "@/components/tasks/tasks-page-client";
import type { Project, Task } from "@/types";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function TasksPage() {
  const supabase = await createClient();

  const [tasksRes, projectsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("*, project:projects(id, name)")
      .order("created_at", { ascending: false }),
    supabase.from("projects").select("*").order("name"),
  ]);

  const tasks = (tasksRes.data ?? []) as Task[];
  const projects = (projectsRes.data ?? []) as Project[];

  return (
    <div>
      <RealtimeRefresher tables={["tasks"]} />
      <TasksPageClient tasks={tasks} projects={projects} />
    </div>
  );
}
