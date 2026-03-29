import { createClient } from "@/lib/supabase/server";
import { ContractForm } from "@/components/contracts/contract-form";
import type { Client } from "@/types";

export default async function NewContractPage() {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("name", { ascending: true });

  const typedClients = (clients ?? []) as Client[];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-sm text-muted-foreground">
          Generate a contract from a template and customize it for your client.
        </p>
      </div>

      <ContractForm clients={typedClients} />
    </div>
  );
}
