import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchInvoicesWithClients } from "@/lib/supabase/queries";
import { InvoicesPageClient } from "@/components/invoices/invoices-page-client";

export default async function InvoicesPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  await queryClient.prefetchQuery({
    queryKey: queryKeys.invoices.list(),
    queryFn: () => fetchInvoicesWithClients(supabase),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <InvoicesPageClient />
    </HydrationBoundary>
  );
}
