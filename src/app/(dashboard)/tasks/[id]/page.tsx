import { notFound, redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchTaskDetail,
  fetchTaskTimeEntries,
  fetchProjectNames,
} from "@/lib/supabase/queries";
import { TaskDetailPageClient } from "@/components/tasks/task-detail-page-client";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.tasks.detail(id),
      queryFn: () => fetchTaskDetail(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.byTask(id),
      queryFn: () => fetchTaskTimeEntries(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.list("all"),
      queryFn: () => fetchProjectNames(supabase),
    }),
  ]);

  const task = queryClient.getQueryData(queryKeys.tasks.detail(id));
  if (!task) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TaskDetailPageClient id={id} userId={user.id} />
    </HydrationBoundary>
  );
}
