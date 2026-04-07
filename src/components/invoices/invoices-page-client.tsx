"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchInvoicesWithClients, fetchUserTier, fetchUsageCounts } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";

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
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // {invoices.length === 0
            ? "no invoices · send to track payments"
            : `${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"} · last updated now`}
        </p>
        <div className="flex items-center gap-2">
          <a
            href="/api/export?type=invoices"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground"
          >
            $ export_csv
          </a>
          <Link
            href="/invoices/new"
            className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
          >
            $ new_invoice
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>
      </div>

      {/* Upgrade notice */}
      {showUpgradeBanner && (
        <TerminalCard className="border-amber-500/40">
          <WindowChrome
            title="~/payshield/invoices/limit"
            tag="free_tier"
            tagTone="destructive"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
              // you&apos;ve used {counts.invoices} of 3 free invoices this month
            </p>
            <Link
              href="/upgrade"
              className="glow-primary inline-flex items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-semibold uppercase tracking-widest text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
            >
              $ upgrade_to_pro
              <span aria-hidden>→</span>
            </Link>
          </div>
        </TerminalCard>
      )}

      {/* Body */}
      <TerminalCard>
        <WindowChrome
          title="~/payshield/invoices"
          tag={invoices.length > 0 ? `${invoices.length}` : "empty"}
          tagTone={invoices.length > 0 ? "primary" : "muted"}
          live={invoices.length > 0}
        />
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
              $ no_invoices_yet
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // create one to start getting paid
            </p>
            <Link
              href="/invoices/new"
              className="glow-primary mt-2 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90"
            >
              $ create_invoice
              <span aria-hidden>→</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-[family-name:var(--font-tech-mono)]">
              <thead>
                <tr className="border-b border-border/60 bg-background/30">
                  {["› invoice", "› client", "› status", "› due_date", "› amount"].map((h, i) => (
                    <th
                      key={h}
                      className={`px-4 py-2.5 text-[9px] uppercase tracking-widest text-muted-foreground/60 ${
                        i === 4 ? "text-right" : "text-left"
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
                    <td className="px-4 py-3 text-[11px] text-foreground/85">
                      {invoice.client?.name ?? (
                        <span className="text-muted-foreground/50">--</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <InvoiceStatusBadge status={invoice.status} />
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-muted-foreground/80">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="px-4 py-3 text-right text-[11px] font-semibold text-foreground">
                      {formatCurrency(invoice.amount, invoice.currency)}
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
