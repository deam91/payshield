"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchInvoicesWithClients, fetchUserTier, fetchUsageCounts } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { UpgradeBanner } from "@/components/layout/upgrade-banner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PlusIcon, ArrowDownTrayIcon, DocumentTextIcon } from "@heroicons/react/24/outline";

export function InvoicesPageClient() {
  const supabase = createClient();

  const { data: invoices = [] } = useQuery({
    queryKey: queryKeys.invoices.list(),
    queryFn: () => fetchInvoicesWithClients(supabase),
  });

  const { data: tier } = useQuery({
    queryKey: queryKeys.usage.tier(),
    queryFn: () => fetchUserTier(supabase),
  });

  const { data: counts } = useQuery({
    queryKey: queryKeys.usage.counts(),
    queryFn: () => fetchUsageCounts(supabase),
  });

  useRealtimeInvalidation(["invoices", "invoice_metrics"]);

  const showUpgradeBanner = tier === "free" && counts && counts.invoices >= 2;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            {invoices.length === 0
              ? "Send invoices and track payments"
              : `${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<a href="/api/export?type=invoices" download />}
          >
            <ArrowDownTrayIcon className="size-3.5" data-icon="inline-start" />
            Export CSV
          </Button>
          <Button
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            render={<Link href="/invoices/new" />}
          >
            <PlusIcon className="size-4" data-icon="inline-start" />
            New Invoice
          </Button>
        </div>
      </div>

      {showUpgradeBanner && (
        <UpgradeBanner
          message={`You've used ${counts.invoices} of 3 invoices this month. Upgrade for unlimited.`}
          feature="invoices"
        />
      )}

      {invoices.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <DocumentTextIcon className="size-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium mb-1">No invoices yet</p>
          <p className="text-sm text-muted-foreground mb-4">
            Create your first invoice and get paid faster.
          </p>
          <Button
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            render={<Link href="/invoices/new" />}
          >
            <PlusIcon className="size-4" data-icon="inline-start" />
            Create Invoice
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {invoice.invoice_number}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {invoice.client?.name ?? (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <InvoiceStatusBadge status={invoice.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(invoice.due_date)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(invoice.amount, invoice.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
