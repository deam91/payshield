import { redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchActiveProjects,
  fetchWeeklyTimeEntriesWithTasks,
  fetchRunningTimeEntry,
  fetchAllClientNames,
  fetchCurrentProfile,
} from "@/lib/supabase/queries";
import { TimePageClient } from "@/components/time/time-page-client";

export default async function TimePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const queryClient = getQueryClient();

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString().slice(0, 10);

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.list("active"),
      queryFn: () => fetchActiveProjects(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.weekly(weekStartKey),
      queryFn: () => fetchWeeklyTimeEntriesWithTasks(supabase, weekStartKey),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.running(),
      queryFn: () => fetchRunningTimeEntry(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.clients.list(),
      queryFn: () => fetchAllClientNames(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.profiles.current(),
      queryFn: () => fetchCurrentProfile(supabase, user.id),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TimePageClient userId={user.id} />
    </HydrationBoundary>
  );
}
