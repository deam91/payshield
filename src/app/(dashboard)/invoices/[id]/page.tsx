import { notFound, redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchInvoiceDetail,
  fetchCurrentProfile,
  fetchInvoiceReminderStages,
} from "@/lib/supabase/queries";
import { InvoiceDetailClient } from "@/components/invoices/invoice-detail-client";

export default async function InvoiceDetailPage({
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
      queryKey: queryKeys.invoices.detail(id),
      queryFn: () => fetchInvoiceDetail(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.profiles.current(),
      queryFn: () => fetchCurrentProfile(supabase, user.id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.reminderStages.byInvoice(id),
      queryFn: () => fetchInvoiceReminderStages(supabase, id),
    }),
  ]);

  // notFound if invoice doesn't exist
  const invoice = queryClient.getQueryData(queryKeys.invoices.detail(id));
  if (!invoice) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <InvoiceDetailClient id={id} userId={user.id} />
    </HydrationBoundary>
  );
}
