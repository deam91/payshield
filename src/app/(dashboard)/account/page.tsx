import { redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchCurrentProfile } from "@/lib/supabase/queries";
import { AccountContent } from "@/components/account/account-content";

export default async function AccountPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const queryClient = getQueryClient();

  await queryClient.prefetchQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, user.id),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AccountContent userId={user.id} userEmail={user.email ?? null} />
    </HydrationBoundary>
  );
}
