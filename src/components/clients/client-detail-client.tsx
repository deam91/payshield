"use client";

import { ClientForm } from "@/components/clients/client-form";
import { PaymentScoreBadge, SCORE_CONFIG } from "@/components/clients/payment-score-badge";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import type { PaymentScore } from "@/lib/payment-scores";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import {
    fetchClientDetail,
    fetchClientInvoices,
    fetchPaymentScores,
} from "@/lib/supabase/queries";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

interface ClientDetailClientProps {
  id: string;
}

const NO_DATA_SCORE: PaymentScore = {
  label: "no_data",
  avg_days_to_pay: 0,
  on_time_rate: 0,
  total_invoices: 0,
  demand_letter_count: 0,
};

function StatRow({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "destructive";
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/30 py-1.5 last:border-b-0">
      <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
        <span className="text-primary/60">$</span> {label} <span className="opacity-30">→</span>
      </span>
      <span
        className={`font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest ${
          tone === "destructive" ? "text-destructive" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function ClientDetailClient({ id }: ClientDetailClientProps) {
  const supabase = createClient();

  const { data: client } = useQuery({
    queryKey: queryKeys.clients.detail(id),
    queryFn: () => fetchClientDetail(supabase, id),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: queryKeys.invoices.list(),
    queryFn: () => fetchClientInvoices(supabase, id),
  });

  const { data: scoresMap } = useQuery({
    queryKey: queryKeys.clients.scores([id]),
    queryFn: async () => {
      const map = await fetchPaymentScores(supabase, [id]);
      return Object.fromEntries(map.entries()) as Record<string, PaymentScore>;
    },
  });

  useRealtimeInvalidation(["clients", "invoices", "invoice_metrics"]);

  if (!client) return null;

  const score = scoresMap?.[id] ?? NO_DATA_SCORE;
  const slug = client.name.toLowerCase().replace(/\s+/g, "_");

  return (
    <div className="flex flex-col gap-5">
      {/* Breadcrumb strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border/50 pb-3">
        <div className="flex flex-col gap-0.5">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground/80">
            ~/payshield/clients/<span className="text-primary">{client.name}</span>
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // added {formatDate(client.created_at)}
          </p>
        </div>
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground"
        >
          ← $ back_to_clients
        </Link>
      </div>

      {/* Sections A + B side-by-side */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Section A - payment_reliability */}
        <TerminalCard>
          <WindowChrome
            title={`~/clients/${slug}/score`}
            tag={score.label}
            tagTone={
              score.label === "excellent"
                ? "tertiary"
                : score.label === "poor"
                ? "destructive"
                : score.label === "no_data"
                ? "muted"
                : "primary"
            }
          />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <PaymentScoreBadge score={score.label} size="md" />
              <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // {SCORE_CONFIG[score.label].description}
              </span>
            </div>
            {score.label !== "no_data" && (
              <div className="rounded-md border border-border/60 bg-background/30 px-4 py-2">
                <StatRow label="invoices" value={score.total_invoices} />
                <StatRow label="on_time_rate" value={`${score.on_time_rate}%`} />
                <StatRow label="avg_days_to_pay" value={score.avg_days_to_pay} />
                {score.demand_letter_count > 0 && (
                  <StatRow
                    label="demand_letters"
                    value={score.demand_letter_count}
                    tone="destructive"
                  />
                )}
              </div>
            )}
          </div>
        </TerminalCard>

        {/* Section B - edit */}
        <TerminalCard>
          <WindowChrome title={`~/clients/${slug}/edit`} tag="edit" tagTone="primary" />
          <ClientForm client={client} bare />
        </TerminalCard>
      </div>

      {/* Section C - invoices */}
      <TerminalCard>
        <WindowChrome
          title={`~/clients/${slug}/invoices`}
          tag={invoices.length > 0 ? `${invoices.length}` : "empty"}
          tagTone={invoices.length > 0 ? "primary" : "muted"}
          live={invoices.length > 0}
        />
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
              $ no_invoices_yet
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // create one for this client to start tracking payments
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-[family-name:var(--font-tech-mono)]">
              <thead>
                <tr className="border-b border-border/60 bg-background/30">
                  {["› invoice", "› due_date", "› amount", "› status"].map((h, i) => (
                    <th
                      key={h}
                      className={`px-4 py-2.5 text-[9px] uppercase tracking-widest text-muted-foreground/60 ${
                        i === 2 ? "text-right" : "text-left"
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="group border-b border-border/30 border-l-2 border-l-transparent transition-colors last:border-b-0 hover:border-l-primary/60 hover:bg-background/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="text-[11px] font-semibold uppercase tracking-wider text-primary/90 hover:text-primary"
                      >
                        {invoice.invoice_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-muted-foreground/80">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="px-4 py-3 text-right text-[11px] font-semibold text-foreground">
                      {formatCurrency(invoice.amount, invoice.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <InvoiceStatusBadge status={invoice.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TerminalCard>
    </div>
  );
}
