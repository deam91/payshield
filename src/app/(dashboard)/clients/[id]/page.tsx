import { notFound } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchClientDetail,
  fetchClientInvoices,
  fetchPaymentScores,
} from "@/lib/supabase/queries";
import { ClientDetailClient } from "@/components/clients/client-detail-client";
import type { PaymentScore } from "@/lib/payment-scores";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.clients.detail(id),
      queryFn: () => fetchClientDetail(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.invoices.list(),
      queryFn: () => fetchClientInvoices(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.clients.scores([id]),
      queryFn: async () => {
        const map = await fetchPaymentScores(supabase, [id]);
        return Object.fromEntries(map.entries()) as Record<string, PaymentScore>;
      },
    }),
  ]);

  const client = queryClient.getQueryData(queryKeys.clients.detail(id));
  if (!client) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ClientDetailClient id={id} />
    </HydrationBoundary>
  );
}
