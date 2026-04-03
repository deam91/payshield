import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProposalsPageClient } from "@/components/proposals/proposals-page-client";
import type { SubscriptionTier } from "@/types";

export default async function ProposalsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: tierData } = await supabase
    .from("subscription_details")
    .select("subscription_tier")
    .eq("user_id", user.id)
    .single();

  const tier = ((tierData?.subscription_tier) ?? "free") as SubscriptionTier;

  return <ProposalsPageClient tier={tier} />;
}
