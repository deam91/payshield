"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/components/analytics/track";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface InvoiceFormProps {
  clients: Client[];
  nextInvoiceNumber: number;
}

export function InvoiceForm({ clients, nextInvoiceNumber }: InvoiceFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    setError(null);

    const formData = new FormData(e.currentTarget);
    const dueDate = formData.get("due_date") as string;
    const supplyDate = (formData.get("supply_date") as string) || null;
    const notes = (formData.get("notes") as string) || null;

    if (lineItems.length === 0 || subtotal <= 0) {
      setError("Please add at least one line item with a positive amount.");
      setLoading(false);
      return;
    }

    if (!clientId) {
      setError("Please select a client.");
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Not authenticated");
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
      setError(insertError.message);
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Invoice Number</Label>
          <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="client">Client *</Label>
          <Select value={clientId} onValueChange={(value) => setClientId(value ?? "")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a client">
                {clientId ? clients.find((c) => c.id === clientId)?.name : undefined}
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
        </div>

        <div className="space-y-2">
          <Label htmlFor="due_date">Due Date *</Label>
          <Input
            id="due_date"
            name="due_date"
            type="date"
            required
            defaultValue={defaultDueDate}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="supply_date">Supply/Service Date</Label>
          <Input
            id="supply_date"
            name="supply_date"
            type="date"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Line Items</Label>
        <LineItemEditor items={lineItems} onChange={setLineItems} />
      </div>

      {/* Tax & Discount */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="tax_rate">Tax Rate (%)</Label>
          <Input
            id="tax_rate"
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={taxRate || ""}
            onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="discount">Discount ($)</Label>
          <Input
            id="discount"
            type="number"
            min="0"
            step="0.01"
            value={discountAmount || ""}
            onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
            placeholder="0.00"
          />
        </div>
        <div className="space-y-2">
          <Label>Total</Label>
          <div className="flex h-8 items-center rounded-lg border bg-muted px-3 text-sm font-bold">
            {formatCurrency(grandTotal)}
          </div>
          {(discountAmount > 0 || taxRate > 0) && (
            <p className="text-[10px] text-muted-foreground">
              Subtotal {formatCurrency(subtotal)}
              {discountAmount > 0 && ` − ${formatCurrency(discountAmount)} discount`}
              {taxRate > 0 && ` + ${formatCurrency(taxAmount)} tax (${taxRate}%)`}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          placeholder="Payment terms, additional notes..."
          rows={3}
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button
          type="submit"
          disabled={loading}
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
        >
          {loading ? "Creating..." : "Create Invoice"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/invoices")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
