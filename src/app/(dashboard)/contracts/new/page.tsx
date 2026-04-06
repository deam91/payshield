import { createClient } from "@/lib/supabase/server";
import { ContractForm } from "@/components/contracts/contract-form";
import type { Client, SubscriptionTier } from "@/types";

export default async function NewContractPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: clients }, { data: sub }, { data: profile }] = await Promise.all([
    supabase.from("clients").select("*").order("name", { ascending: true }),
    user
      ? supabase
          .from("subscription_details")
          .select("subscription_tier")
          .eq("user_id", user.id)
          .single()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from("profiles")
          .select("business_name, display_name")
          .eq("id", user.id)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const typedClients = (clients ?? []) as Client[];
  const tier = ((sub as { subscription_tier: string } | null)?.subscription_tier ?? "free") as SubscriptionTier;
  const providerName =
    (profile as { business_name: string | null; display_name: string | null } | null)?.business_name ??
    (profile as { business_name: string | null; display_name: string | null } | null)?.display_name ??
    "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-sm text-muted-foreground">
          Generate a contract from a template and customize it for your client.
        </p>
      </div>

      <ContractForm clients={typedClients} tier={tier} providerName={providerName} />
    </div>
  );
}
