"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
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
import { generateInvoiceNumber, calculateLineItemsTotal } from "@/lib/utils";
import type { Client, LineItem } from "@/types";

interface InvoiceFormProps {
  clients: Client[];
  nextInvoiceNumber: number;
}

export function InvoiceForm({ clients, nextInvoiceNumber }: InvoiceFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", quantity: 1, rate: 0, amount: 0 },
  ]);

  const invoiceNumber = generateInvoiceNumber("INV", nextInvoiceNumber);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const dueDate = formData.get("due_date") as string;
    const notes = (formData.get("notes") as string) || null;
    const total = calculateLineItemsTotal(lineItems);

    if (lineItems.length === 0 || total <= 0) {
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
        amount: total,
        currency: "USD",
        due_date: dueDate,
        line_items: lineItems,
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

    router.push(`/invoices/${data.id}`);
    router.refresh();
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
          <Input value={invoiceNumber} disabled />
        </div>

        <div className="space-y-2">
          <Label htmlFor="client">Client *</Label>
          <Select value={clientId} onValueChange={(value) => setClientId(value ?? "")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a client">
                {(value: string) => value ? clients.find((c) => c.id === value)?.name ?? value : null}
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
      </div>

      <div className="space-y-2">
        <Label>Line Items</Label>
        <LineItemEditor items={lineItems} onChange={setLineItems} />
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
          className="bg-primary-container text-primary-foreground hover:bg-primary-container/90"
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
