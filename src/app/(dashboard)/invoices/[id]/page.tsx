import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";
import type { Invoice } from "@/types";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();

  if (error || !invoice) {
    notFound();
  }

  const typed = invoice as Invoice;
  const overdueDays = daysOverdue(typed.due_date);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {typed.invoice_number}
            </h1>
            <InvoiceStatusBadge status={typed.status} />
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Created {formatDate(typed.created_at)}
            {typed.status === "overdue" || (typed.status === "sent" && overdueDays > 0)
              ? ` \u00b7 ${overdueDays} day${overdueDays === 1 ? "" : "s"} overdue`
              : ""}
          </p>
        </div>
        <InvoiceActions invoice={typed} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Client Info */}
        <Card size="sm">
          <CardHeader>
            <CardTitle>Client</CardTitle>
          </CardHeader>
          <CardContent>
            {typed.client ? (
              <div className="space-y-1">
                <Link
                  href={`/clients/${typed.client.id}`}
                  className="font-medium text-[#4C6FFF] hover:underline"
                >
                  {typed.client.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {typed.client.email}
                </p>
                {typed.client.company && (
                  <p className="text-sm text-muted-foreground">
                    {typed.client.company}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No client linked</p>
            )}
          </CardContent>
        </Card>

        {/* Payment Info */}
        <Card size="sm">
          <CardHeader>
            <CardTitle>Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-2xl font-bold">
                {formatCurrency(typed.amount, typed.currency)}
              </p>
              <p className="text-sm text-muted-foreground">
                Due {formatDate(typed.due_date)}
              </p>
              {typed.paid_date && (
                <p className="text-sm text-green-600">
                  Paid on {formatDate(typed.paid_date)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tracking Info */}
        <Card size="sm">
          <CardHeader>
            <CardTitle>Tracking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Views:</span>{" "}
                <span className="font-medium">{typed.view_count}</span>
              </p>
              {typed.first_viewed_at && (
                <p>
                  <span className="text-muted-foreground">First viewed:</span>{" "}
                  {formatDate(typed.first_viewed_at)}
                </p>
              )}
              {typed.last_viewed_at && (
                <p>
                  <span className="text-muted-foreground">Last viewed:</span>{" "}
                  {formatDate(typed.last_viewed_at)}
                </p>
              )}
              {typed.view_count === 0 && (
                <p className="text-muted-foreground">Not yet viewed</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Items */}
      <Card>
        <CardHeader>
          <CardTitle>Line Items</CardTitle>
          <CardDescription>
            {typed.line_items.length}{" "}
            {typed.line_items.length === 1 ? "item" : "items"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-20 text-right">Qty</TableHead>
                  <TableHead className="w-28 text-right">Rate</TableHead>
                  <TableHead className="w-28 text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {typed.line_items.map((item, i) => (
                  <TableRow key={i}>
                    <TableCell>{item.description || "Untitled"}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.rate, typed.currency)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(item.amount, typed.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="text-right font-semibold">
                    Total
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(typed.amount, typed.currency)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      {typed.notes && (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {typed.notes}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
