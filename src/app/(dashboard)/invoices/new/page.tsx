import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import type { Client } from "@/types";

export default async function NewInvoicePage() {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("name", { ascending: true });

  const typedClients = (clients ?? []) as Client[];

  const { count } = await supabase
    .from("invoices")
    .select("*", { count: "exact", head: true });

  const nextNumber = (count ?? 0) + 1;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Invoice</h1>
        <p className="text-sm text-muted-foreground">
          Create and send an invoice to your client.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
          <CardDescription>
            Fill in the information below to create a new invoice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InvoiceForm
            clients={typedClients}
            nextInvoiceNumber={nextNumber}
          />
        </CardContent>
      </Card>
    </div>
  );
}
