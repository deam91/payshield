import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProposalForm } from "@/components/proposals/proposal-form";
import type { Client, SubscriptionTier } from "@/types";

export default async function NewProposalPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [clientsRes, tierRes] = await Promise.all([
    supabase.from("clients").select("*").order("name", { ascending: true }),
    supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single(),
  ]);

  const clients = (clientsRes.data ?? []) as Client[];
  const tier = ((tierRes.data?.subscription_tier) ?? "free") as SubscriptionTier;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Proposal</h1>
        <p className="text-sm text-muted-foreground">
          Create a professional proposal to send to your client.
        </p>
      </div>
      <ProposalForm clients={clients} tier={tier} />
    </div>
  );
}
