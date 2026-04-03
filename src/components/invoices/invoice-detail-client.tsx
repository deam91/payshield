"use client";

import { useEffect, useRef, useState } from "react";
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
import { LineItemEditor } from "@/components/invoices/line-item-editor";
import { ReminderTimeline } from "@/components/invoices/reminder-timeline";
import { EscalationActions } from "@/components/invoices/escalation-actions";
import { DemandLetterDialog } from "@/components/invoices/demand-letter-dialog";
import { ApplyLateFeeButton } from "@/components/invoices/apply-late-fee-button";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { PdfPanel } from "@/components/ui/pdf-panel";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, EyeIcon } from "@heroicons/react/24/outline";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";
import type { LineItem } from "@/types";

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

  // --- Editable form state ---
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [taxRate, setTaxRate] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [isEditMode, setIsEditMode] = useState(false);
  const [displayPdfUrl, setDisplayPdfUrl] = useState<string | null>(null);
  const [pdfRefreshKey, setPdfRefreshKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const initialized = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editSnapshot = useRef<{
    lineItems: LineItem[];
    notes: string;
    dueDate: string;
    taxRate: number;
    discountAmount: number;
  } | null>(null);

  // Initialize form once when invoice data first arrives
  useEffect(() => {
    if (invoice && !initialized.current) {
      setLineItems(invoice.line_items);
      setNotes(invoice.notes ?? "");
      setDueDate(invoice.due_date);
      setTaxRate(invoice.tax_rate);
      setDiscountAmount(invoice.discount_amount);
      setDisplayPdfUrl(invoice.pdf_url ?? null);
      initialized.current = true;
    }
  }, [invoice]);

  // Debounced auto-save — only fires while in edit mode
  useEffect(() => {
    if (!initialized.current || !isEditMode) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (savedTimer.current) clearTimeout(savedTimer.current);

    // Snapshot current values into this closure
    const snapshot = { lineItems, notes, dueDate, taxRate, discountAmount };

    saveTimer.current = setTimeout(async () => {
      setSaveStatus("saving");
      const subtotal = snapshot.lineItems.reduce((s, i) => s + i.amount, 0);
      const taxAmt = (subtotal * snapshot.taxRate) / 100;
      const total = subtotal - snapshot.discountAmount + taxAmt;

      const res = await fetch(`/api/invoices/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          line_items: snapshot.lineItems,
          notes: snapshot.notes || null,
          due_date: snapshot.dueDate,
          tax_rate: snapshot.taxRate,
          discount_amount: snapshot.discountAmount,
        }),
      });

      if (res.ok) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        queryClient.setQueryData(queryKeys.invoices.detail(id), (old: any) =>
          old
            ? {
                ...old,
                line_items: snapshot.lineItems,
                notes: snapshot.notes || null,
                due_date: snapshot.dueDate,
                tax_rate: snapshot.taxRate,
                discount_amount: snapshot.discountAmount,
                tax_amount: taxAmt,
                amount: total,
              }
            : old
        );
        setSaveStatus("saved");
        savedTimer.current = setTimeout(() => setSaveStatus("idle"), 2000);
      } else {
        setSaveStatus("idle");
      }
    }, 1000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineItems, notes, dueDate, taxRate, discountAmount, isEditMode]);

  function handleEdit() {
    editSnapshot.current = { lineItems, notes, dueDate, taxRate, discountAmount };
    setIsEditMode(true);
  }

  async function handleCancel() {
    const snap = editSnapshot.current;
    if (!snap) { setIsEditMode(false); return; }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setLineItems(snap.lineItems);
    setNotes(snap.notes);
    setDueDate(snap.dueDate);
    setTaxRate(snap.taxRate);
    setDiscountAmount(snap.discountAmount);
    await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        line_items: snap.lineItems,
        notes: snap.notes || null,
        due_date: snap.dueDate,
        tax_rate: snap.taxRate,
        discount_amount: snap.discountAmount,
      }),
    });
    setIsEditMode(false);
  }

  async function handleSave() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setIsSaving(true);
    await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        line_items: lineItems,
        notes: notes || null,
        due_date: dueDate,
        tax_rate: taxRate,
        discount_amount: discountAmount,
      }),
    });
    const res = await fetch("/api/invoice/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceId: id }),
    });
    if (res.ok) {
      const data = await res.json() as { pdf_url: string };
      const newPath = data.pdf_url;
      setDisplayPdfUrl(newPath);
      setPdfRefreshKey((k) => k + 1);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      queryClient.setQueryData(queryKeys.invoices.detail(id), (old: any) =>
        old ? { ...old, pdf_url: newPath } : old
      );
    }
    setIsSaving(false);
    setIsEditMode(false);
  }

  if (!invoice) return null;

  // Compute derived totals from local form state for live display
  const subtotal = lineItems.reduce((s, i) => s + i.amount, 0);
  const taxAmt = (subtotal * taxRate) / 100;
  const total = subtotal - discountAmount + taxAmt;

  const overdueDays = daysOverdue(invoice.due_date);

  return (
    <DocumentViewerLayout
      left={
        <PdfPanel
          key={pdfRefreshKey}
          title={`${invoice.invoice_number}.pdf`}
          pdfUrl={displayPdfUrl}
          generateEndpoint="/api/invoice/generate-pdf"
          generateBody={{ invoiceId: id }}
          onGenerated={(url) => { setDisplayPdfUrl(url); setPdfRefreshKey((k) => k + 1); }}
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

          {/* Invoice Details */}
          <section className="bg-surface-low rounded-xl border p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Invoice Details
              </h3>
              {isEditMode ? (
                <div className="flex items-center gap-2">
                  {saveStatus === "saving" && <span className="text-xs text-muted-foreground">Saving…</span>}
                  {saveStatus === "saved" && <span className="text-xs text-muted-foreground">Saved ✓</span>}
                  <Button variant="ghost" size="sm" onClick={handleCancel} disabled={isSaving}>Cancel</Button>
                  <Button size="sm" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? "Saving…" : "Save"}
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={handleEdit}>Edit</Button>
              )}
            </div>

            {isEditMode ? (
              <LineItemEditor items={lineItems} onChange={setLineItems} />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="pb-2 font-medium">Description</th>
                    <th className="pb-2 font-medium text-right pl-4 w-12">Qty</th>
                    <th className="pb-2 font-medium text-right pl-4 w-24">Rate</th>
                    <th className="pb-2 font-medium text-right pl-4 w-24">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((item, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 align-top">{item.description}</td>
                      <td className="py-2 text-right pl-4 align-top">{item.quantity}</td>
                      <td className="py-2 text-right pl-4 align-top">{formatCurrency(item.rate, invoice.currency)}</td>
                      <td className="py-2 text-right pl-4 align-top">{formatCurrency(item.amount, invoice.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Tax Rate (%)</label>
                {isEditMode ? (
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                  />
                ) : (
                  <p className="text-sm">{taxRate}%</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  Discount ({invoice.currency})
                </label>
                {isEditMode ? (
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                  />
                ) : (
                  <p className="text-sm">{formatCurrency(discountAmount, invoice.currency)}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Due Date</label>
              {isEditMode ? (
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              ) : (
                <p className="text-sm">{dueDate ? formatDate(dueDate) : "—"}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Notes</label>
              {isEditMode ? (
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Payment terms, bank details, additional info…"
                  rows={3}
                />
              ) : notes ? (
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{notes}</p>
              ) : (
                <p className="text-sm text-muted-foreground">—</p>
              )}
            </div>

            {/* Live totals */}
            <div className="space-y-1 text-sm border-t pt-4">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, invoice.currency)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Discount</span>
                  <span>−{formatCurrency(discountAmount, invoice.currency)}</span>
                </div>
              )}
              {taxRate > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Tax ({taxRate}%)</span>
                  <span>{formatCurrency(taxAmt, invoice.currency)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-1">
                <span>Total</span>
                <span>{formatCurrency(total, invoice.currency)}</span>
              </div>
            </div>
          </section>

          {/* Activity Timeline */}
          <section className="bg-surface-low rounded-xl border p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-6">
              Activity
            </h3>
            <div className="relative space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-highest">
              <div className="relative pl-8">
                <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                <div className="text-sm font-semibold">Created</div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(invoice.created_at)}
                </div>
              </div>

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

          {/* Reminders */}
          {reminders.length > 0 && (
            <section className="bg-surface-low rounded-xl border p-6">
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

          {/* Escalation */}
          {(invoice.status === "overdue" || invoice.status === "sent" || invoice.status === "viewed") && (
            <section className="bg-surface-low rounded-xl border p-6">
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
          <section className="bg-surface-low rounded-xl border p-6">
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

          {/* Late fee */}
          {invoice.status === "overdue" &&
            !invoice.late_fee_applied_at &&
            profile &&
            profile.late_fee_value > 0 && (
              <section className="bg-surface-low rounded-xl border p-6">
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                  Late Fee
                </h3>
                <ApplyLateFeeButton
                  invoiceId={invoice.id}
                  invoiceAmount={invoice.amount}
                  lateFeeType={profile.late_fee_type ?? "percentage"}
                  lateFeeValue={profile.late_fee_value}
                  currency={invoice.currency}
                />
              </section>
            )}

          {/* Tracking */}
          <section className="bg-surface-low rounded-xl border p-6">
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
