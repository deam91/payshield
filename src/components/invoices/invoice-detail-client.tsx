"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchInvoiceDetail,
  fetchCurrentProfile,
  fetchInvoiceReminderStages,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { ReminderTimeline } from "@/components/invoices/reminder-timeline";
import { EscalationActions } from "@/components/invoices/escalation-actions";
import { DemandLetterDialog } from "@/components/invoices/demand-letter-dialog";
import { ApplyLateFeeButton } from "@/components/invoices/apply-late-fee-button";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { DocumentEditor } from "@/components/ui/document-editor";
import { generateInvoiceHtml } from "@/lib/invoices/html-template";
import { ArrowLeftIcon, EyeIcon } from "@heroicons/react/24/outline";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";

interface InvoiceDetailClientProps {
  id: string;
  userId: string;
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

export function InvoiceDetailClient({ id, userId }: InvoiceDetailClientProps) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const { data: invoice } = useQuery({
    queryKey: queryKeys.invoices.detail(id),
    queryFn: () => fetchInvoiceDetail(supabase, id),
  });

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  const { data: reminders = [] } = useQuery({
    queryKey: queryKeys.reminderStages.byInvoice(id),
    queryFn: () => fetchInvoiceReminderStages(supabase, id),
  });

  useRealtimeInvalidation(["invoices", "invoice_metrics", "reminder_stages"]);

  function handlePdfGenerated(pdfUrl: string) {
    queryClient.setQueryData(
      queryKeys.invoices.detail(id),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (old: any) => old ? { ...old, pdf_url: pdfUrl } : old
    );
  }

  function handleEditorSave(html: string): Promise<void> {
    return fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content_html: html }),
    }).then(() => {
      queryClient.setQueryData(
        queryKeys.invoices.detail(id),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (old: any) => old ? { ...old, content_html: html } : old
      )
    })
  }

  if (!invoice) return null;

  const initialHtml = invoice.content_html ?? (profile ? generateInvoiceHtml(invoice, profile) : "");

  const overdueDays = daysOverdue(invoice.due_date);

  return (
    <DocumentViewerLayout
      left={
        <DocumentEditor
          initialHtml={initialHtml}
          onSave={handleEditorSave}
          className="h-full"
        />
      }
      right={
        <div className="p-6 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <nav className="flex items-center gap-2 text-muted-foreground mb-3">
                <Link href="/invoices" className="hover:text-primary transition-colors flex items-center gap-1">
                  <ArrowLeftIcon className="size-4" />
                  <span className="text-sm font-medium">Invoices</span>
                </Link>
              </nav>
              <div className="flex items-center gap-4">
                <h1 className="text-3xl font-mono font-medium tracking-tight">
                  {invoice.invoice_number}
                </h1>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              {invoice.status === "overdue" && overdueDays > 0 && (
                <p className="text-sm text-destructive mt-1">
                  {overdueDays} day{overdueDays === 1 ? "" : "s"} overdue
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {(invoice.status === "overdue" || invoice.status === "sent" || invoice.status === "viewed") && (
                <DemandLetterDialog invoiceId={id} />
              )}
              <InvoiceActions invoice={invoice} />
            </div>
          </div>

          {/* Activity Timeline */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-6">
              Activity
            </h3>
            <div className="relative space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-highest">
              {/* Created */}
              <div className="relative pl-8">
                <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                <div className="text-sm font-semibold">Created</div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(invoice.created_at)}
                </div>
              </div>

              {/* Sent */}
              {invoice.status !== "draft" && (
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                  <div className="text-sm font-semibold">
                    Sent to {invoice.client?.email ?? "client"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(invoice.created_at)}
                  </div>
                </div>
              )}

              {/* Viewed */}
              {invoice.first_viewed_at && (
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-primary-container border-4 border-surface-low" />
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-primary">
                      Viewed by client
                    </span>
                    {invoice.view_count > 1 && (
                      <span className="px-1.5 py-0.5 rounded bg-primary/20 text-[10px] text-primary font-bold">
                        {invoice.view_count} times
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <EyeIcon className="size-3" />
                    {invoice.last_viewed_at
                      ? `Most recent: ${getRelativeTime(invoice.last_viewed_at)}`
                      : formatDate(invoice.first_viewed_at)}
                  </div>
                </div>
              )}

              {/* Reminder stages sent */}
              {reminders
                .filter((r) => r.sent_at)
                .map((r) => (
                  <div key={r.id} className="relative pl-8">
                    <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                    <div className="text-sm font-semibold">
                      Reminder Stage {r.stage_number} sent
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(r.sent_at!)}
                    </div>
                  </div>
                ))}

              {/* Paid */}
              {invoice.status === "paid" && invoice.paid_date && (
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-tertiary border-4 border-surface-low" />
                  <div className="text-sm font-semibold text-tertiary">
                    Payment received
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(invoice.paid_date)}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Reminders Section */}
          {reminders.length > 0 && (
            <section className="bg-surface-low rounded-xl p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Reminders
                </h3>
                {invoice.status !== "paid" && invoice.status !== "cancelled" && (
                  <span className="px-2 py-0.5 rounded bg-primary text-[10px] font-black uppercase text-primary-foreground">
                    Active
                  </span>
                )}
              </div>
              <ReminderTimeline stages={reminders} />
            </section>
          )}

          {/* Escalation Override */}
          {(invoice.status === "overdue" || invoice.status === "sent" || invoice.status === "viewed") && (
            <section className="bg-surface-low rounded-xl p-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                Escalation
              </h3>
              <EscalationActions
                invoice={invoice}
                reminders={reminders}
                isPro={profile?.subscription_tier === "pro"}
              />
            </section>
          )}

          {/* Client */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Client
            </h3>
            {invoice.client ? (
              <div className="space-y-1">
                <Link
                  href={`/clients/${invoice.client.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {invoice.client.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {invoice.client.email}
                </p>
                {invoice.client.company && (
                  <p className="text-sm text-muted-foreground">
                    {invoice.client.company}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No client linked</p>
            )}
          </section>

          {/* Payment */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Payment
            </h3>
            <div className="space-y-1">
              <p className="text-2xl font-bold">
                {formatCurrency(invoice.amount, invoice.currency)}
              </p>
              <p className="text-sm text-muted-foreground">
                Due {formatDate(invoice.due_date)}
              </p>
              {invoice.late_fee_amount > 0 && (
                <p className="text-sm text-amber-400">
                  Includes {formatCurrency(invoice.late_fee_amount, invoice.currency)} late fee
                </p>
              )}
              {invoice.paid_date && (
                <p className="text-sm text-tertiary font-medium">
                  Paid on {formatDate(invoice.paid_date)}
                </p>
              )}
            </div>
            {invoice.status === "overdue" &&
              !invoice.late_fee_applied_at &&
              profile &&
              profile.late_fee_value > 0 && (
                <ApplyLateFeeButton
                  invoiceId={invoice.id}
                  invoiceAmount={invoice.amount}
                  lateFeeType={profile.late_fee_type ?? "percentage"}
                  lateFeeValue={profile.late_fee_value}
                  currency={invoice.currency}
                />
              )}
          </section>

          {/* Tracking */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Tracking
            </h3>
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Views:</span>{" "}
                <span className="font-medium">{invoice.view_count}</span>
              </p>
              {invoice.first_viewed_at && (
                <p>
                  <span className="text-muted-foreground">First viewed:</span>{" "}
                  {formatDate(invoice.first_viewed_at)}
                </p>
              )}
              {invoice.last_viewed_at && (
                <p>
                  <span className="text-muted-foreground">Last viewed:</span>{" "}
                  {formatDate(invoice.last_viewed_at)}
                </p>
              )}
              {invoice.view_count === 0 && (
                <p className="text-muted-foreground">Not yet viewed</p>
              )}
            </div>
          </section>
        </div>
      }
    />
  );
}
