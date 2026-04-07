"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/components/analytics/track";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LineItemEditor } from "@/components/invoices/line-item-editor";
import { generateInvoiceNumber, calculateLineItemsTotal, formatCurrency } from "@/lib/utils";
import type { Client, LineItem } from "@/types";
import { toast } from "sonner";
import {
  NumberedFieldLabel,
  TerminalCard,
  TerminalFieldWrap,
  TerminalTextareaWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";

interface InvoiceFormProps {
  clients: Client[];
  nextInvoiceNumber: number;
}

export function InvoiceForm({ clients, nextInvoiceNumber }: InvoiceFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [clientId, setClientId] = useState<string>("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", quantity: 1, rate: 0, amount: 0 },
  ]);
  const [taxRate, setTaxRate] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [invoiceNumber, setInvoiceNumber] = useState(() =>
    generateInvoiceNumber("INV", nextInvoiceNumber)
  );

  const subtotal = useMemo(() => calculateLineItemsTotal(lineItems), [lineItems]);
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = taxable * (taxRate / 100);
  const grandTotal = taxable + taxAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const dueDate = formData.get("due_date") as string;
    const supplyDate = (formData.get("supply_date") as string) || null;
    const notes = (formData.get("notes") as string) || null;

    if (lineItems.length === 0 || subtotal <= 0) {
      toast.error("Please add at least one line item with a positive amount.");
      setLoading(false);
      return;
    }

    if (!clientId) {
      toast.error("Please select a client.");
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Not authenticated");
      setLoading(false);
      return;
    }

    const { data, error: insertError } = await supabase
      .from("invoices")
      .insert({
        user_id: user.id,
        client_id: clientId,
        invoice_number: invoiceNumber,
        status: "draft",
        amount: grandTotal,
        currency: "USD",
        due_date: dueDate,
        supply_date: supplyDate,
        line_items: lineItems,
        tax_rate: taxRate,
        tax_amount: taxAmount,
        discount_amount: discountAmount,
        notes,
      })
      .select("id")
      .single();

    if (insertError) {
      toast.error(insertError.message);
      setLoading(false);
      return;
    }

    // Generate PDF in background
    fetch("/api/invoice/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceId: data.id }),
    }).catch(() => {});

    trackEvent("create_invoice", "conversion");
    queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.usage.counts() });
    router.push(`/invoices/${data.id}`);
  }

  // Default due date: 30 days from now
  const defaultDueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const selectedClient = clients.find((c) => c.id === clientId);

  return (
    <TerminalCard>
      <WindowChrome title="~/payshield/invoices/new.draft" live />
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
        {/* 01 — Client / 02 — Invoice number */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="01" name="client · required" htmlFor="if-client" />
            <TerminalFieldWrap>
              <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
                <SelectTrigger id="if-client" className={`w-full ${terminalSelectTriggerClass}`}>
                  <SelectValue placeholder="select client">
                    {selectedClient ? selectedClient.name : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                      {client.company ? ` (${client.company})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TerminalFieldWrap>
          </div>
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="02" name="invoice_number" htmlFor="if-number" />
            <TerminalFieldWrap>
              <Input
                id="if-number"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
        </div>

        {/* 03 — Due date / 04 — Supply date */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="03" name="due_date · required" htmlFor="if-due" />
            <TerminalFieldWrap>
              <Input
                id="if-due"
                name="due_date"
                type="date"
                required
                defaultValue={defaultDueDate}
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="04" name="supply_date · optional" htmlFor="if-supply" />
            <TerminalFieldWrap>
              <Input
                id="if-supply"
                name="supply_date"
                type="date"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
        </div>

        {/* 05 — Line items */}
        <div className="flex flex-col gap-2">
          <NumberedFieldLabel index="05" name="line_items[]" />
          <LineItemEditor items={lineItems} onChange={setLineItems} />
        </div>

        {/* 06 — Tax / 07 — Discount */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="06" name="tax_rate · %" htmlFor="if-tax" />
            <TerminalFieldWrap>
              <Input
                id="if-tax"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={taxRate || ""}
                onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="07" name="discount · usd" htmlFor="if-discount" />
            <TerminalFieldWrap>
              <Input
                id="if-discount"
                type="number"
                min="0"
                step="0.01"
                value={discountAmount || ""}
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
        </div>

        {/* Totals callout */}
        <div className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3">
          <div className="mb-2 flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
            <span className="text-primary/60">$</span>
            <span>totals</span>
            <span className="opacity-40">→</span>
          </div>
          <dl className="space-y-1 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest">
            <div className="flex justify-between text-muted-foreground/80">
              <dt>subtotal</dt>
              <dd>{formatCurrency(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-muted-foreground/80">
                <dt>− discount</dt>
                <dd>{formatCurrency(discountAmount)}</dd>
              </div>
            )}
            {taxRate > 0 && (
              <div className="flex justify-between text-muted-foreground/80">
                <dt>+ tax ({taxRate}%)</dt>
                <dd>{formatCurrency(taxAmount)}</dd>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-border/40 pt-1.5 text-foreground">
              <dt className="text-primary/90">total →</dt>
              <dd className="text-base font-semibold text-primary">
                {formatCurrency(grandTotal)}
              </dd>
            </div>
          </dl>
        </div>

        {/* 08 — Notes */}
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="08" name="notes · optional" htmlFor="if-notes" />
          <TerminalTextareaWrap>
            <Textarea
              id="if-notes"
              name="notes"
              placeholder="payment terms · additional notes…"
              rows={3}
              className={terminalTextareaClass}
            />
          </TerminalTextareaWrap>
        </div>

        <div className="flex justify-end gap-2 border-t border-dashed border-border/50 pt-4">
          <button
            type="button"
            onClick={() => router.push("/invoices")}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            $ cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "$ creating..." : "$ create_invoice"}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>
      </form>
    </TerminalCard>
  );
}
