import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchInvoicesWithClients,
  fetchOverdueInvoices,
  fetchWeeklyTimeEntries,
  fetchSentReminderStages,
  fetchPendingReminderStages,
} from "@/lib/supabase/queries";
import { DashboardPageClient } from "@/components/dashboard/dashboard-page-client";

export default async function DashboardPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString().slice(0, 10);

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.invoices.list(),
      queryFn: () => fetchInvoicesWithClients(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.invoices.overdue(),
      queryFn: () => fetchOverdueInvoices(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.weekly(weekStartKey),
      queryFn: () => fetchWeeklyTimeEntries(supabase, weekStartKey),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.reminderStages.sent(),
      queryFn: () => fetchSentReminderStages(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.reminderStages.pending(),
      queryFn: () => fetchPendingReminderStages(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DashboardPageClient />
    </HydrationBoundary>
  );
}
