import { notFound, redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchContractDetail, fetchCurrentProfile } from "@/lib/supabase/queries";
import { ContractDetailClient } from "@/components/contracts/contract-detail-client";

export default async function ContractDetailPage({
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
      queryKey: queryKeys.contracts.detail(id),
      queryFn: () => fetchContractDetail(supabase, id),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.profiles.current(),
      queryFn: () => fetchCurrentProfile(supabase, user.id),
    }),
  ]);

  const contract = queryClient.getQueryData(queryKeys.contracts.detail(id));
  if (!contract) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ContractDetailClient id={id} userId={user.id} />
    </HydrationBoundary>
  );
}
