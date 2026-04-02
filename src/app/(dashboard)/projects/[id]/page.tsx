import { notFound } from "next/navigation";
import { startOfWeek } from "date-fns";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchProjectDetail,
  fetchProjectTasks,
  fetchProjectTimeEntries,
  fetchProjectWeeklyTime,
  fetchProjectTotalTime,
  fetchProjectExpenses,
} from "@/lib/supabase/queries";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";

export default async function ProjectHubPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const queryClient = getQueryClient();

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.detail(id),
      queryFn: () => fetchProjectDetail(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.tasks.byProject(id),
      queryFn: () => fetchProjectTasks(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.byProject(id),
      queryFn: () => fetchProjectTimeEntries(supabase, id, 10),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.weeklyByProject(id, weekStart),
      queryFn: () => fetchProjectWeeklyTime(supabase, id, weekStart),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.totalByProject(id),
      queryFn: () => fetchProjectTotalTime(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.expenses.byProject(id),
      queryFn: () => fetchProjectExpenses(supabase, id, 10),
    }),
  ]);

  const project = queryClient.getQueryData(queryKeys.projects.detail(id));
  if (!project) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProjectDetailClient id={id} />
    </HydrationBoundary>
  );
}
