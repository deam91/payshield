import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { ReminderTimeline } from "@/components/invoices/reminder-timeline";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";
import { InvoiceDownloadButton } from "@/components/invoices/invoice-download-button";
import { EscalationActions } from "@/components/invoices/escalation-actions";
import { DemandLetterDialog } from "@/components/invoices/demand-letter-dialog";
import { ArrowLeftIcon, EyeIcon } from "@heroicons/react/24/outline";
import { ApplyLateFeeButton } from "@/components/invoices/apply-late-fee-button";
import type { Invoice, Profile, ReminderStageRecord } from "@/types";
import { RealtimeRefresher } from "@/components/realtime-refresher";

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

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [invoiceRes, profileRes, remindersRes] = await Promise.all([
    supabase
      .from("invoices")
      .select("*, client:clients(*)")
      .eq("id", id)
      .single(),
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user!.id)
      .single(),
    supabase
      .from("reminder_stages")
      .select("*")
      .eq("invoice_id", id)
      .order("stage_number"),
  ]);

  if (!invoiceRes.data) notFound();

  const invoice = invoiceRes.data as Invoice;
  const profile = profileRes.data as Profile | null;
  const reminders = (remindersRes.data ?? []) as ReminderStageRecord[];
  const overdueDays = daysOverdue(invoice.due_date);

  const businessName = profile?.business_name || "My Business";
  const businessEmail = profile?.email || user!.email || "";

  return (
    <div className="space-y-8">
      <RealtimeRefresher tables={["invoices", "reminder_stages"]} />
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
          <InvoiceDownloadButton invoiceId={id} pdfUrl={invoice.pdf_url} />
          {(invoice.status === "overdue" || invoice.status === "sent" || invoice.status === "viewed") && (
            <DemandLetterDialog invoiceId={id} />
          )}
          <InvoiceActions invoice={invoice} />
        </div>
      </div>

      {/* Main Content: 8/4 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Invoice Preview */}
        <div className="lg:col-span-8">
          <div className="bg-surface-low rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/5">
            {/* White paper invoice */}
            <div className="bg-white p-12 text-[#1a1a1a] min-h-[700px] flex flex-col justify-between">
              <div>
                {/* Header: Business + Invoice */}
                <div className="flex justify-between items-start mb-16">
                  <div>
                    <div className="text-2xl font-black tracking-tighter mb-6 text-black">
                      {businessName}
                    </div>
                    <div className="text-sm text-gray-500 leading-relaxed">
                      {profile?.address_line1 && <>{profile.address_line1}<br/></>}
                      {profile?.address_line2 && <>{profile.address_line2}<br/></>}
                      {profile?.country && <>{profile.country}<br/></>}
                      {businessEmail && <>{businessEmail}<br/></>}
                      {profile?.phone && <>{profile.phone}<br/></>}
                      {profile?.tax_id && <>Tax ID: {profile.tax_id}</>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-4xl font-mono font-medium mb-2">
                      INVOICE
                    </div>
                    <div className="text-sm text-gray-500">
                      Issued: {formatDate(invoice.created_at)}
                    </div>
                    <div className="text-sm text-gray-500">
                      Due: {formatDate(invoice.due_date)}
                    </div>
                    {invoice.supply_date && (
                      <div className="text-sm text-gray-500">
                        Service: {formatDate(invoice.supply_date)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bill To */}
                <div className="mb-16">
                  <div className="text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
                    Bill To
                  </div>
                  {invoice.client ? (
                    <>
                      <div className="font-bold text-lg">
                        {invoice.client.name}
                      </div>
                      {invoice.client.company && (
                        <div className="text-gray-600">
                          {invoice.client.company}
                        </div>
                      )}
                      {invoice.client.address_line1 && (
                        <div className="text-gray-500 text-sm">
                          {invoice.client.address_line1}
                        </div>
                      )}
                      {invoice.client.address_line2 && (
                        <div className="text-gray-500 text-sm">
                          {invoice.client.address_line2}
                        </div>
                      )}
                      {invoice.client.country && (
                        <div className="text-gray-500 text-sm">
                          {invoice.client.country}
                        </div>
                      )}
                      <div className="text-gray-500 text-sm">
                        {invoice.client.email}
                      </div>
                    </>
                  ) : (
                    <div className="text-gray-400">No client</div>
                  )}
                </div>

                {/* Line Items Table */}
                <div className="mb-12">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b-2 border-gray-100">
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                          Description
                        </th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold text-right w-20">
                          Qty
                        </th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold text-right w-28">
                          Rate
                        </th>
                        <th className="py-4 text-[10px] uppercase tracking-widest text-gray-400 font-bold text-right w-28">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {invoice.line_items.map((item, i) => (
                        <tr key={i}>
                          <td className="py-6">
                            <div className="font-bold">
                              {item.description || "Untitled"}
                            </div>
                          </td>
                          <td className="py-6 text-right text-gray-600">
                            {item.quantity}
                          </td>
                          <td className="py-6 text-right font-mono text-gray-600">
                            {formatCurrency(item.rate, invoice.currency)}
                          </td>
                          <td className="py-6 text-right font-mono font-medium">
                            {formatCurrency(item.amount, invoice.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summary */}
                <div className="flex justify-end">
                  <div className="w-64 space-y-3">
                    <div className="flex justify-between text-sm text-gray-500">
                      <span>Subtotal</span>
                      <span className="font-mono">
                        {formatCurrency(
                          invoice.line_items.reduce((s, i) => s + i.amount, 0),
                          invoice.currency
                        )}
                      </span>
                    </div>
                    {invoice.discount_amount > 0 && (
                      <div className="flex justify-between text-sm text-gray-500">
                        <span>Discount</span>
                        <span className="font-mono">
                          -{formatCurrency(invoice.discount_amount, invoice.currency)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm text-gray-500">
                      <span>Tax ({invoice.tax_rate}%)</span>
                      <span className="font-mono">
                        {formatCurrency(invoice.tax_amount, invoice.currency)}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-gray-100 flex justify-between font-bold text-xl">
                      <span>Total</span>
                      <span className="font-mono">
                        {formatCurrency(invoice.amount, invoice.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer: Notes + Pay Button */}
              <div className="mt-20 pt-8 border-t border-gray-50">
                {invoice.notes && (
                  <>
                    <div className="text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
                      Notes
                    </div>
                    <p className="text-sm text-gray-500 mb-8 whitespace-pre-wrap">
                      {invoice.notes}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sidebar */}
        <div className="lg:col-span-4 space-y-8">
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
      </div>
    </div>
  );
}
