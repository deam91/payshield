import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ClientForm } from "@/components/clients/client-form";
import { PaymentScoreBadge, SCORE_CONFIG } from "@/components/clients/payment-score-badge";
import { getClientPaymentScores } from "@/lib/payment-scores-server";
import { formatDate, formatCurrency } from "@/lib/utils";
import type { Client, Invoice } from "@/types";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: client, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !client) {
    notFound();
  }

  const typedClient = client as Client;

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*")
    .eq("client_id", id)
    .order("created_at", { ascending: false });

  const typedInvoices = (invoices ?? []) as Invoice[];

  const scoresMap = await getClientPaymentScores(supabase, [id]);
  const score = scoresMap.get(id) ?? { label: "no_data" as const, avg_days_to_pay: 0, on_time_rate: 0, total_invoices: 0, demand_letter_count: 0 };

  const statusColor: Record<string, string> = {
    draft: "secondary",
    sent: "outline",
    viewed: "outline",
    overdue: "destructive",
    paid: "default",
    cancelled: "secondary",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {typedClient.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Added {formatDate(typedClient.created_at)}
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
                  <span className="font-medium text-amber-400">{score.demand_letter_count}</span>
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
            <CardDescription>
              Update client information below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ClientForm client={typedClient} />
          </CardContent>
        </Card>

        {/* Invoices */}
        <Card>
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
            <CardDescription>
              {typedInvoices.length}{" "}
              {typedInvoices.length === 1 ? "invoice" : "invoices"} for this
              client.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {typedInvoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No invoices yet for this client.
              </p>
            ) : (
              <ul className="divide-y">
                {typedInvoices.map((invoice) => (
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
                          (statusColor[invoice.status] as "default" | "secondary" | "outline" | "destructive") ??
                          "secondary"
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
