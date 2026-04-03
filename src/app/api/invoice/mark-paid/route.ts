import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json({ error: "invoiceId is required" }, { status: 400 });
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify the invoice exists and belongs to the user
    const { data: invoice, error: fetchError } = await supabase
      .from("invoices")
      .select("id, status")
      .eq("id", invoiceId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (invoice.status === "paid") {
      return NextResponse.json({ error: "Invoice is already paid" }, { status: 400 });
    }

    // Update invoice status to paid
    const { error: updateError } = await supabase
      .from("invoices")
      .update({
        status: "paid",
        paid_date: new Date().toISOString().split("T")[0],
      })
      .eq("id", invoiceId)
      .eq("user_id", user.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Skip any pending reminders for this invoice
    const { error: reminderError } = await supabase
      .from("reminder_stages")
      .update({ is_skipped: true })
      .eq("invoice_id", invoiceId)
      .is("sent_at", null);

    if (reminderError) {
      // Non-critical: log but don't fail the request
      console.error("Failed to skip reminders:", reminderError.message);
    }

    await createNotification(supabase, {
      userId: user.id,
      type: "invoice_paid",
      title: "Invoice marked as paid",
      message: `Invoice ${invoiceId} has been marked as paid`,
      resourceType: "invoice",
      resourceId: invoiceId,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
