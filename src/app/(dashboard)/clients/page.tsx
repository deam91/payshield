import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ClientTable } from "@/components/clients/client-table";
import { getClientPaymentScores } from "@/lib/payment-scores-server";
import { PlusIcon } from "@heroicons/react/24/outline";
import type { Client } from "@/types";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function ClientsPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  const clients = (data ?? []) as Client[];
  const scores = await getClientPaymentScores(supabase, clients.map((c) => c.id));

  return (
    <div className="space-y-6">
      <RealtimeRefresher tables={["clients"]} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            {clients.length} {clients.length === 1 ? "client" : "clients"}
          </p>
        </div>
        <Link
          href="/clients/new"
          className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-container/90 transition-colors"
        >
          <PlusIcon className="size-4" />
          Add Client
        </Link>
      </div>

      <ClientTable clients={clients} scores={scores} />
    </div>
  );
}
