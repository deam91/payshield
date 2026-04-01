import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchTasksWithProjects, fetchAllProjects } from "@/lib/supabase/queries";
import { TasksPageClient } from "@/components/tasks/tasks-page-client";

export default async function TasksPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.tasks.list(),
      queryFn: () => fetchTasksWithProjects(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.list("all"),
      queryFn: () => fetchAllProjects(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TasksPageClient />
    </HydrationBoundary>
  );
}
