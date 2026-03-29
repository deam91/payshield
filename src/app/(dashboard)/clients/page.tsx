import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ClientTable } from "@/components/clients/client-table";
import { Plus } from "lucide-react";
import type { Client } from "@/types";

export default async function ClientsPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  const clients = (data ?? []) as Client[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            {clients.length} {clients.length === 1 ? "client" : "clients"}
          </p>
        </div>
        <Button className="bg-[#4C6FFF] hover:bg-[#4C6FFF]/90" render={<Link href="/clients/new" />}>
          <Plus className="size-4" data-icon="inline-start" />
          Add Client
        </Button>
      </div>

      <ClientTable clients={clients} />
    </div>
  );
}
