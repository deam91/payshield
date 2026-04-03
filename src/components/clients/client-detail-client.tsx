"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchClientDetail,
  fetchClientInvoices,
  fetchPaymentScores,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ClientForm } from "@/components/clients/client-form";
import { PaymentScoreBadge, SCORE_CONFIG } from "@/components/clients/payment-score-badge";
import { formatDate, formatCurrency } from "@/lib/utils";
import type { PaymentScore } from "@/lib/payment-scores";

interface ClientDetailClientProps {
  id: string;
}

const statusColor: Record<string, string> = {
  draft: "secondary",
  sent: "outline",
  viewed: "outline",
  overdue: "destructive",
  paid: "default",
  cancelled: "secondary",
};

const NO_DATA_SCORE: PaymentScore = {
  label: "no_data",
  avg_days_to_pay: 0,
  on_time_rate: 0,
  total_invoices: 0,
  demand_letter_count: 0,
};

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{client.name}</h1>
        <p className="text-sm text-muted-foreground">
          Added {formatDate(client.created_at)}
        </p>
      </div>

      {/* Payment Reliability */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Reliability</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 mb-3">
            <PaymentScoreBadge score={score.label} size="md" />
            <span className="text-sm text-muted-foreground">
              {SCORE_CONFIG[score.label].description}
            </span>
          </div>
          {score.label !== "no_data" && (
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Invoices:</span>{" "}
                <span className="font-medium">{score.total_invoices}</span>
              </p>
              <p>
                <span className="text-muted-foreground">On-time rate:</span>{" "}
                <span className="font-medium">{score.on_time_rate}%</span>
              </p>
              <p>
                <span className="text-muted-foreground">Avg days to pay:</span>{" "}
                <span className="font-medium">{score.avg_days_to_pay}</span>
              </p>
              {score.demand_letter_count > 0 && (
                <p>
                  <span className="text-muted-foreground">Demand letters:</span>{" "}
                  <span className="font-medium text-amber-400">
                    {score.demand_letter_count}
                  </span>
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Edit Form */}
        <Card>
          <CardHeader>
            <CardTitle>Edit Client</CardTitle>
            <CardDescription>Update client information below.</CardDescription>
          </CardHeader>
          <CardContent>
            <ClientForm client={client} />
          </CardContent>
        </Card>

        {/* Invoices */}
        <Card>
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
            <CardDescription>
              {invoices.length}{" "}
              {invoices.length === 1 ? "invoice" : "invoices"} for this client.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No invoices yet for this client.
              </p>
            ) : (
              <ul className="divide-y">
                {invoices.map((invoice) => (
                  <li
                    key={invoice.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-0.5">
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        {invoice.invoice_number}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Due {formatDate(invoice.due_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        {formatCurrency(invoice.amount, invoice.currency)}
                      </span>
                      <Badge
                        variant={
                          (statusColor[invoice.status] as
                            | "default"
                            | "secondary"
                            | "outline"
                            | "destructive") ?? "secondary"
                        }
                      >
                        {invoice.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
