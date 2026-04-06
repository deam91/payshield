import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { STAGE_CONFIG } from "@/lib/reminders";
import type { LineItem } from "@/types";

interface InvoicePatch {
  content_html?: string;
  line_items?: LineItem[];
  notes?: string | null;
  due_date?: string;
  tax_rate?: number;
  discount_amount?: number;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as InvoicePatch;

    // Build update payload
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updates: Record<string, any> = {};

    if (body.content_html !== undefined) updates.content_html = body.content_html;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.due_date !== undefined) updates.due_date = body.due_date;

    if (body.line_items !== undefined) updates.line_items = body.line_items;
    if (body.tax_rate !== undefined) updates.tax_rate = body.tax_rate;
    if (body.discount_amount !== undefined) updates.discount_amount = body.discount_amount;

    // Recalculate derived amounts when structured fields change
    if (body.line_items !== undefined || body.tax_rate !== undefined || body.discount_amount !== undefined) {
      // Fetch current record to fill in any field not in this patch
      const { data: current } = await supabase
        .from("invoices")
        .select("line_items, tax_rate, discount_amount")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

      if (current) {
        const items: LineItem[] = body.line_items ?? current.line_items ?? [];
        const taxRate: number = body.tax_rate ?? current.tax_rate ?? 0;
        const discount: number = body.discount_amount ?? current.discount_amount ?? 0;

        const subtotal = items.reduce((s, i) => s + i.amount, 0);
        updates.tax_amount = (subtotal * taxRate) / 100;
        updates.amount = subtotal - discount + updates.tax_amount;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const { error } = await supabase
      .from("invoices")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Reschedule unsent reminders when due date changes
    if (body.due_date) {
      const due = new Date(body.due_date);
      const { data: pending } = await supabase
        .from("reminder_stages")
        .select("id, stage_number")
        .eq("invoice_id", id)
        .is("sent_at", null)
        .eq("is_skipped", false);

      if (pending && pending.length > 0) {
        for (const row of pending) {
          const config = STAGE_CONFIG[row.stage_number as keyof typeof STAGE_CONFIG];
          if (!config) continue;
          const newDate = new Date(due);
          newDate.setDate(newDate.getDate() + config.dayOffset);
          await supabase
            .from("reminder_stages")
            .update({ scheduled_for: newDate.toISOString() })
            .eq("id", row.id);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
