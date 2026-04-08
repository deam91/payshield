import { createReminderSchedule } from "@/lib/reminders";
import { createClient } from "@/lib/supabase/server";
import type { Invoice, SubscriptionTier } from "@/types";
import { NextResponse } from "next/server";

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

    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .select("*, client:clients(*)")
      .eq("id", invoiceId)
      .eq("user_id", user.id)
      .single();

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const typed = invoice as Invoice;

    if (!typed.client) {
      return NextResponse.json({ error: "Invoice has no client" }, { status: 400 });
    }

    // Update status to "sent" - the DB trigger (pg_net) calls the Edge Function to send email
    const { error: updateError } = await supabase
      .from("invoices")
      .update({ status: "sent" })
      .eq("id", invoiceId)
      .eq("user_id", user.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Create reminder stages based on user's subscription tier
    const { data: sub } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((sub as { subscription_tier: string } | null)?.subscription_tier ?? "free") as SubscriptionTier;
    const reminderStages = createReminderSchedule(typed.due_date, tier);

    if (reminderStages.length > 0) {
      await supabase.from("reminder_stages").insert(
        reminderStages.map((stage) => ({
          invoice_id: invoiceId,
          stage: stage.stage,
          stage_number: stage.stage_number,
          scheduled_for: stage.scheduled_for,
          channel: stage.channel,
          is_paused: false,
          is_skipped: false,
        }))
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
