import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchExpenses } from "@/lib/supabase/queries";
import { ExpensesPageClient } from "@/components/expenses/expenses-page-client";

export default async function ExpensesPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  await queryClient.prefetchQuery({
    queryKey: queryKeys.expenses.list(),
    queryFn: () => fetchExpenses(supabase),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ExpensesPageClient />
    </HydrationBoundary>
  );
}
