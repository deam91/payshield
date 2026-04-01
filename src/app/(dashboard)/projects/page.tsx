import { redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchProjects,
  fetchAllTasksSummary,
  fetchAllTimeEntriesSummary,
  fetchCurrentProfile,
  fetchProjectCount,
} from "@/lib/supabase/queries";
import { ProjectsPageClient } from "@/components/projects/projects-page-client";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const params = await searchParams;
  const statusFilter = params.status ?? "active";

  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.list(statusFilter),
      queryFn: () => fetchProjects(supabase, statusFilter),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.tasks.list(),
      queryFn: () => fetchAllTasksSummary(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: ["time_entries", "summary"],
      queryFn: () => fetchAllTimeEntriesSummary(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.profiles.current(),
      queryFn: () => fetchCurrentProfile(supabase, user.id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.count(),
      queryFn: () => fetchProjectCount(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProjectsPageClient userId={user.id} />
    </HydrationBoundary>
  );
}
