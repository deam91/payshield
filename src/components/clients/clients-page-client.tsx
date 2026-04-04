"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchClients, fetchPaymentScores } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { ClientTable } from "@/components/clients/client-table";
import { PlusIcon } from "@heroicons/react/24/outline";
import type { PaymentScore } from "@/lib/payment-scores";

export function ClientsPageClient() {
  const supabase = createClient();

  const { data: clients = [] } = useQuery({
    queryKey: queryKeys.clients.list(),
    queryFn: () => fetchClients(supabase),
  });

  const clientIds = useMemo(() => clients.map((c) => c.id), [clients]);

  const { data: scoresRecord } = useQuery<Record<string, PaymentScore>>({
    queryKey: queryKeys.clients.scores(clientIds),
    queryFn: async () => {
      const map = await fetchPaymentScores(supabase, clientIds);
      return Object.fromEntries(map);
    },
    enabled: clientIds.length > 0,
  });

  // Convert plain object back to Map for ClientTable
  const scores = useMemo<Map<string, PaymentScore>>(() => {
    if (!scoresRecord) return new Map();
    return new Map(Object.entries(scoresRecord));
  }, [scoresRecord]);

  useRealtimeInvalidation(["clients"]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            {clients.length === 0
              ? "Manage clients and track payment reliability"
              : `${clients.length} ${clients.length === 1 ? "client" : "clients"}`}
          </p>
        </div>
        <Link
          href="/clients/new"
          className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-on-primary-container hover:bg-primary-container/90 transition-colors"
        >
          <PlusIcon className="size-4" />
          Add Client
        </Link>
      </div>

      <ClientTable clients={clients} scores={scores} />
    </div>
  );
}
