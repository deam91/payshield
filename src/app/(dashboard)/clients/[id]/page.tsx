import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ClientForm } from "@/components/clients/client-form";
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
                        className="text-sm font-medium text-[#4C6FFF] hover:underline"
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
