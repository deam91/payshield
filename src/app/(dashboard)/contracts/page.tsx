import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchContractsWithClients } from "@/lib/supabase/queries";
import { ContractsPageClient } from "@/components/contracts/contracts-page-client";

export default async function ContractsPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  await queryClient.prefetchQuery({
    queryKey: queryKeys.contracts.list(),
    queryFn: () => fetchContractsWithClients(supabase),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ContractsPageClient />
    </HydrationBoundary>
  );
}
