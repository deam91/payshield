"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchClients, fetchPaymentScores } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { ClientTable } from "@/components/clients/client-table";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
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

  const scores = useMemo<Map<string, PaymentScore>>(() => {
    if (!scoresRecord) return new Map();
    return new Map(Object.entries(scoresRecord));
  }, [scoresRecord]);

  useRealtimeInvalidation(["clients"]);

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // {clients.length === 0
            ? "no clients · add one to start"
            : `${clients.length} ${clients.length === 1 ? "client" : "clients"} · last_updated_now`}
        </p>
        <Link
          href="/clients/new"
          className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
        >
          $ new_client
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </div>

      {/* Body */}
      <TerminalCard>
        <WindowChrome
          title="~/payshield/clients"
          tag={clients.length > 0 ? `${clients.length}` : "empty"}
          tagTone={clients.length > 0 ? "primary" : "muted"}
          live={clients.length > 0}
        />
        <ClientTable clients={clients} scores={scores} />
      </TerminalCard>
    </div>
  );
}
