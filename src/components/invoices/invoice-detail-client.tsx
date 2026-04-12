"use client";

import { ApplyLateFeeButton } from "@/components/invoices/apply-late-fee-button";
import { DemandLetterDialog } from "@/components/invoices/demand-letter-dialog";
import { EscalationActions } from "@/components/invoices/escalation-actions";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { LineItemEditor } from "@/components/invoices/line-item-editor";
import { ReminderTimeline } from "@/components/invoices/reminder-timeline";
import {
    NumberedFieldLabel,
    TerminalFieldWrap,
    TerminalTextareaWrap,
    terminalInputClass,
    terminalTextareaClass
} from "@/components/shared/terminal";
import { DatePicker } from "@/components/ui/date-picker";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { Input } from "@/components/ui/input";
import { PdfPanel } from "@/components/ui/pdf-panel";
import { Textarea } from "@/components/ui/textarea";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import {
    fetchCurrentProfile,
    fetchInvoiceDetail,
    fetchInvoiceReminderStages,
} from "@/lib/supabase/queries";
import { daysOverdue, formatCurrency, formatDate } from "@/lib/utils";
import type { LineItem } from "@/types";
import { ArrowLeftIcon, EyeIcon } from "@heroicons/react/24/outline";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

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

const cardSection =
  "rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl overflow-hidden";

const sectionHeader =
  "flex items-center justify-between border-b border-border/60 bg-background/40 px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground";

const monoButton =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

const monoButtonPrimary =
  "group glow-primary inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";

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
  const [hasUnsyncedPdf, setHasUnsyncedPdf] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isResending, setIsResending] = useState(false);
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

  useEffect(() => {
    if (!initialized.current || !isEditMode) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (savedTimer.current) clearTimeout(savedTimer.current);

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
    if (!snap) {
      setIsEditMode(false);
      return;
    }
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
      const data = (await res.json()) as { pdf_url: string };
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
    if (invoice && invoice.status !== "draft") {
      setHasUnsyncedPdf(true);
    }
  }

  async function handleRegeneratePdf() {
    setIsRegenerating(true);
    try {
      const res = await fetch("/api/invoice/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { pdf_url: string };
        setDisplayPdfUrl(data.pdf_url);
        setPdfRefreshKey((k) => k + 1);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        queryClient.setQueryData(queryKeys.invoices.detail(id), (old: any) =>
          old ? { ...old, pdf_url: data.pdf_url } : old
        );
        toast.success("PDF regenerated");
      }
    } finally {
      setIsRegenerating(false);
    }
  }

  async function handleResend() {
    setIsResending(true);
    try {
      const res = await fetch("/api/invoice/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: id }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to resend");
      }
      toast.success("Updated invoice sent to client");
      setHasUnsyncedPdf(false);
      setPdfRefreshKey((k) => k + 1);
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsResending(false);
    }
  }

  if (!invoice) return null;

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
          onGenerated={(url) => {
            setDisplayPdfUrl(url);
            setPdfRefreshKey((k) => k + 1);
          }}
        />
      }
      right={
        <div className="space-y-6 p-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Link
                href="/invoices"
                className="mb-3 inline-flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
              >
                <ArrowLeftIcon className="size-3.5" />
                $ back_to_invoices
              </Link>
              <div className="flex items-center gap-3">
                <h1 className="font-[family-name:var(--font-tech-mono)] text-2xl font-semibold tracking-tight text-foreground">
                  {invoice.invoice_number}
                </h1>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              {invoice.status === "overdue" && overdueDays > 0 && (
                <p className="mt-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-destructive">
                  // {overdueDays} day{overdueDays === 1 ? "" : "s"}_overdue
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {(invoice.status === "overdue" ||
                invoice.status === "sent" ||
                invoice.status === "viewed") && <DemandLetterDialog invoiceId={id} />}
              <InvoiceActions invoice={invoice} />
            </div>
          </div>

          {/* Updated invoice actions */}
          {hasUnsyncedPdf && !isEditMode && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
              <span className="flex-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                // invoice updated — pdf is out of sync
              </span>
              <button
                type="button"
                onClick={handleRegeneratePdf}
                disabled={isRegenerating || isResending}
                className={monoButton}
              >
                {isRegenerating ? "$ regenerating..." : "$ regenerate_pdf"}
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={isRegenerating || isResending}
                className={monoButtonPrimary}
              >
                {isResending ? "$ sending..." : "$ resend_to_client"}
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
            </div>
          )}

          {/* Invoice Details */}
          <section className={cardSection}>
            <div className={sectionHeader}>
              <span>
                <span className="text-primary/60">//</span> invoice.details
              </span>
              <div className="flex items-center gap-2">
                {isEditMode && saveStatus === "saving" && (
                  <span className="text-[9px] text-muted-foreground/70">$ syncing...</span>
                )}
                {isEditMode && saveStatus === "saved" && (
                  <span className="text-[9px] text-tertiary">$ saved ✓</span>
                )}
                {isEditMode ? (
                  <>
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isSaving}
                      className={monoButton}
                    >
                      $ cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className={monoButtonPrimary}
                    >
                      {isSaving ? "$ saving..." : "$ save"}
                      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                        →
                      </span>
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={handleEdit} className={monoButton}>
                    $ edit
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-5 p-5">
              {isEditMode ? (
                <LineItemEditor items={lineItems} onChange={setLineItems} />
              ) : (
                <div className="overflow-hidden rounded-md border border-border/60 bg-background/30">
                  <div className="grid grid-cols-[1fr_60px_100px_110px] gap-2 border-b border-border/60 bg-background/40 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                    <span>› description</span>
                    <span className="text-right">› qty</span>
                    <span className="text-right">› rate</span>
                    <span className="text-right">› amount</span>
                  </div>
                  {lineItems.map((item, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-[1fr_60px_100px_110px] gap-2 border-b border-border/30 px-3 py-2 text-[11px] last:border-b-0"
                    >
                      <span className="text-foreground/85">{item.description}</span>
                      <span className="text-right font-[family-name:var(--font-tech-mono)] text-muted-foreground/80">
                        {item.quantity}
                      </span>
                      <span className="text-right font-[family-name:var(--font-tech-mono)] text-muted-foreground/80">
                        {formatCurrency(item.rate, invoice.currency)}
                      </span>
                      <span className="text-right font-[family-name:var(--font-tech-mono)] font-semibold text-foreground">
                        {formatCurrency(item.amount, invoice.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="·" name="tax_rate · %" />
                  {isEditMode ? (
                    <TerminalFieldWrap>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={taxRate}
                        onChange={(e) => setTaxRate(Number(e.target.value))}
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  ) : (
                    <p className="font-[family-name:var(--font-tech-mono)] text-[11px] text-foreground">
                      {taxRate}%
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="·" name={`discount · ${invoice.currency.toLowerCase()}`} />
                  {isEditMode ? (
                    <TerminalFieldWrap>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discountAmount}
                        onChange={(e) => setDiscountAmount(Number(e.target.value))}
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  ) : (
                    <p className="font-[family-name:var(--font-tech-mono)] text-[11px] text-foreground">
                      {formatCurrency(discountAmount, invoice.currency)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="·" name="due_date" />
                {isEditMode ? (
                  <DatePicker value={dueDate} onChange={setDueDate} />
                ) : (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[11px] text-foreground">
                    {dueDate ? formatDate(dueDate) : "-"}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="·" name="notes" />
                {isEditMode ? (
                  <TerminalTextareaWrap>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="payment terms · bank details · additional info…"
                      rows={3}
                      className={terminalTextareaClass}
                    />
                  </TerminalTextareaWrap>
                ) : notes ? (
                  <p className="whitespace-pre-wrap text-sm text-foreground/85">{notes}</p>
                ) : (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/50">
                    // none
                  </p>
                )}
              </div>

              {/* Live totals */}
              <div className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3">
                <div className="mb-2 flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
                  <span className="text-primary/60">$</span>
                  <span>totals</span>
                  <span className="opacity-40">→</span>
                </div>
                <dl className="space-y-1 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest">
                  <div className="flex justify-between text-muted-foreground/80">
                    <dt>subtotal</dt>
                    <dd>{formatCurrency(subtotal, invoice.currency)}</dd>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-muted-foreground/80">
                      <dt>− discount</dt>
                      <dd>{formatCurrency(discountAmount, invoice.currency)}</dd>
                    </div>
                  )}
                  {taxRate > 0 && (
                    <div className="flex justify-between text-muted-foreground/80">
                      <dt>+ tax ({taxRate}%)</dt>
                      <dd>{formatCurrency(taxAmt, invoice.currency)}</dd>
                    </div>
                  )}
                  <div className="mt-1 flex justify-between border-t border-border/40 pt-1.5">
                    <dt className="text-primary/90">total →</dt>
                    <dd className="text-base font-semibold text-primary">
                      {formatCurrency(total, invoice.currency)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* Activity */}
          <section className={cardSection}>
            <div className={sectionHeader}>
              <span>
                <span className="text-primary/60">//</span> invoice.activity
              </span>
            </div>
            <div className="p-5">
              <div className="relative space-y-5 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-px before:border-l before:border-dashed before:border-border/60">
                <TimelineNode
                  label="created"
                  date={formatDate(invoice.created_at)}
                  tone="muted"
                />
                {invoice.status !== "draft" && (
                  <TimelineNode
                    label={`sent_to_${invoice.client?.email ?? "client"}`}
                    date={formatDate(invoice.created_at)}
                    tone="primary"
                  />
                )}
                {invoice.first_viewed_at && (
                  <div className="relative pl-8">
                    <span className="absolute left-0 top-1 size-4 rounded-full border-2 border-surface-low bg-primary" />
                    <div className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest text-primary">
                        viewed_by_client
                      </span>
                      {invoice.view_count > 1 && (
                        <span className="rounded-sm border border-primary/40 bg-primary/10 px-1.5 py-[1px] font-[family-name:var(--font-tech-mono)] text-[9px] font-semibold uppercase tracking-widest text-primary">
                          ×{invoice.view_count}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
                      <EyeIcon className="size-3" />
                      {invoice.last_viewed_at
                        ? `latest: ${getRelativeTime(invoice.last_viewed_at)}`
                        : formatDate(invoice.first_viewed_at)}
                    </div>
                  </div>
                )}
                {reminders
                  .filter((r) => r.sent_at)
                  .map((r) => (
                    <TimelineNode
                      key={r.id}
                      label={`reminder_${r.stage_number}_sent`}
                      date={formatDate(r.sent_at!)}
                      tone="muted"
                    />
                  ))}
                {invoice.status === "paid" && invoice.paid_date && (
                  <TimelineNode
                    label="payment_received"
                    date={formatDate(invoice.paid_date)}
                    tone="tertiary"
                  />
                )}
              </div>
            </div>
          </section>

          {/* Reminders */}
          {reminders.length > 0 && (
            <section className={cardSection}>
              <div className={sectionHeader}>
                <span>
                  <span className="text-primary/60">//</span> invoice.reminders
                </span>
                <div className="flex items-center gap-2">
                  {(() => {
                    if (invoice.status === "paid" || invoice.status === "cancelled") return null;
                    const next = [...reminders]
                      .sort((a, b) => a.stage_number - b.stage_number)
                      .find((r) => !r.sent_at && !r.is_skipped);
                    if (next) {
                      return (
                        <span className="text-[9px] text-muted-foreground/70">
                          next: {formatDate(next.scheduled_for)}
                          {next.is_paused && " (paused)"}
                        </span>
                      );
                    }
                    // All reminders sent — show when the last one was sent
                    const lastSent = [...reminders]
                      .filter((r) => r.sent_at)
                      .sort((a, b) => b.stage_number - a.stage_number)[0];
                    if (lastSent) {
                      return (
                        <span className="text-[9px] text-muted-foreground/70">
                          all sent
                        </span>
                      );
                    }
                    return null;
                  })()}
                  {invoice.status !== "paid" && invoice.status !== "cancelled" && (
                    <span className="rounded-sm border border-primary/40 bg-primary/10 px-1.5 py-[1px] text-[9px] font-semibold text-primary">
                      [ active ]
                    </span>
                  )}
                </div>
              </div>
              <div className="p-5">
                <ReminderTimeline stages={reminders} />
              </div>
            </section>
          )}

          {/* Escalation */}
          {(invoice.status === "overdue" ||
            invoice.status === "sent" ||
            invoice.status === "viewed") && (
            <section className={cardSection}>
              <div className={sectionHeader}>
                <span>
                  <span className="text-primary/60">//</span> invoice.escalation
                </span>
              </div>
              <div className="p-5">
                <EscalationActions
                  invoice={invoice}
                  reminders={reminders}
                  isPro={profile?.subscription_tier === "pro"}
                />
              </div>
            </section>
          )}

          {/* Contract / Milestone link */}
          {invoice.contract && (
            <section className={cardSection}>
              <div className={sectionHeader}>
                <span>
                  <span className="text-primary/60">//</span> invoice.contract
                </span>
              </div>
              <div className="p-5 space-y-1.5">
                <Link
                  href={`/contracts/${invoice.contract.id}`}
                  className="font-[family-name:var(--font-tech-mono)] text-[12px] font-semibold uppercase tracking-wider text-primary hover:underline"
                >
                  {invoice.contract.title}
                </Link>
                {invoice.milestone && (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/80">
                    // milestone: {invoice.milestone.title}
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Client */}
          <section className={cardSection}>
            <div className={sectionHeader}>
              <span>
                <span className="text-primary/60">//</span> invoice.client
              </span>
            </div>
            <div className="p-5">
              {invoice.client ? (
                <div className="space-y-1">
                  <Link
                    href={`/clients/${invoice.client.id}`}
                    className="font-[family-name:var(--font-tech-mono)] text-[12px] font-semibold uppercase tracking-wider text-primary hover:underline"
                  >
                    {invoice.client.name}
                  </Link>
                  <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/80">
                    {invoice.client.email}
                  </p>
                  {invoice.client.company && (
                    <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
                      // {invoice.client.company}
                    </p>
                  )}
                </div>
              ) : (
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
                  // no client linked
                </p>
              )}
            </div>
          </section>

          {/* Late fee */}
          {invoice.status === "overdue" &&
            !invoice.late_fee_applied_at &&
            profile &&
            profile.late_fee_value > 0 && (
              <section className={cardSection}>
                <div className={sectionHeader}>
                  <span>
                    <span className="text-primary/60">//</span> invoice.late_fee
                  </span>
                </div>
                <div className="p-5">
                  <ApplyLateFeeButton
                    invoiceId={invoice.id}
                    invoiceAmount={invoice.amount}
                    lateFeeType={profile.late_fee_type ?? "percentage"}
                    lateFeeValue={profile.late_fee_value}
                    currency={invoice.currency}
                  />
                </div>
              </section>
            )}

          {/* Tracking */}
          <section className={cardSection}>
            <div className={sectionHeader}>
              <span>
                <span className="text-primary/60">//</span> invoice.tracking
              </span>
            </div>
            <div className="space-y-1.5 p-5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest">
              <p className="text-muted-foreground/80">
                <span className="text-primary/60">$ views →</span>{" "}
                <span className="text-foreground">{invoice.view_count}</span>
              </p>
              {invoice.first_viewed_at && (
                <p className="text-muted-foreground/80">
                  <span className="text-primary/60">$ first_viewed →</span>{" "}
                  <span className="text-foreground/85">{formatDate(invoice.first_viewed_at)}</span>
                </p>
              )}
              {invoice.last_viewed_at && (
                <p className="text-muted-foreground/80">
                  <span className="text-primary/60">$ last_viewed →</span>{" "}
                  <span className="text-foreground/85">{formatDate(invoice.last_viewed_at)}</span>
                </p>
              )}
              {invoice.view_count === 0 && (
                <p className="text-muted-foreground/60">// not yet viewed</p>
              )}
            </div>
          </section>
        </div>
      }
    />
  );
}

function TimelineNode({
  label,
  date,
  tone,
}: {
  label: string;
  date: string;
  tone: "muted" | "primary" | "tertiary";
}) {
  const dot =
    tone === "tertiary" ? "bg-tertiary" : tone === "primary" ? "bg-primary" : "bg-muted-foreground/40";
  const text =
    tone === "tertiary"
      ? "text-tertiary"
      : tone === "primary"
        ? "text-primary"
        : "text-foreground/85";
  return (
    <div className="relative pl-8">
      <span className={`absolute left-0 top-1 size-4 rounded-full border-2 border-surface-low ${dot}`} />
      <div
        className={`font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest ${text}`}
      >
        {label}
      </div>
      <div className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
        {date}
      </div>
    </div>
  );
}
