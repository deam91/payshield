import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchClients, fetchPaymentScores } from "@/lib/supabase/queries";
import { ClientsPageClient } from "@/components/clients/clients-page-client";

export default async function ClientsPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  // Fetch clients first so we have their IDs for the scores query
  const clients = await queryClient.fetchQuery({
    queryKey: queryKeys.clients.list(),
    queryFn: () => fetchClients(supabase),
  });

  const clientIds = clients.map((c) => c.id);

  if (clientIds.length > 0) {
    await queryClient.prefetchQuery({
      queryKey: queryKeys.clients.scores(clientIds),
      queryFn: async () => {
        const map = await fetchPaymentScores(supabase, clientIds);
        return Object.fromEntries(map);
      },
    });
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ClientsPageClient />
    </HydrationBoundary>
  );
}
