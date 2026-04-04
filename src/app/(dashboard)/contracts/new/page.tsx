import { createClient } from "@/lib/supabase/server";
import { ContractForm } from "@/components/contracts/contract-form";
import type { Client, Profile, SubscriptionTier } from "@/types";

export default async function NewContractPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: clients }, { data: profile }] = await Promise.all([
    supabase.from("clients").select("*").order("name", { ascending: true }),
    user
      ? supabase
          .from("profiles")
          .select("subscription_tier")
          .eq("id", user.id)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const typedClients = (clients ?? []) as Client[];
  const tier = ((profile as Profile | null)?.subscription_tier ?? "free") as SubscriptionTier;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-sm text-muted-foreground">
          Generate a contract from a template and customize it for your client.
        </p>
      </div>

      <ContractForm clients={typedClients} tier={tier} />
    </div>
  );
}
