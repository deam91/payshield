import { generateInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { storePdf } from "@/lib/pdf/storage";
import { createReminderSchedule } from "@/lib/reminders";
import { createClient } from "@/lib/supabase/server";
import type { Invoice, Profile, SubscriptionTier } from "@/types";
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

    // Ensure PDF exists before sending — the Edge Function attaches it to the email
    if (!typed.pdf_url) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      const pdfBuffer = await generateInvoicePdf(typed, profile as Profile);
      const pdfUrl = await storePdf(supabase, user.id, "invoices", invoiceId, pdfBuffer);

      await supabase
        .from("invoices")
        .update({ pdf_url: pdfUrl })
        .eq("id", invoiceId)
        .eq("user_id", user.id);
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

    // Resolve late payment config from contract or profile
    const { data: sub } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((sub as { subscription_tier: string } | null)?.subscription_tier ?? "free") as SubscriptionTier;

    let latePaymentLimitDays = 14;
    let demandLetterOffsetDays = 3;

    if (typed.contract_id) {
      const { data: contractDetails } = await supabase
        .from("contract_details")
        .select("late_payment_limit_days, demand_letter_offset_days")
        .eq("contract_id", typed.contract_id)
        .single();
      if (contractDetails) {
        latePaymentLimitDays = contractDetails.late_payment_limit_days;
        demandLetterOffsetDays = contractDetails.demand_letter_offset_days;
      }
    } else {
      const { data: profile } = await supabase
        .from("profiles")
        .select("late_payment_limit_days")
        .eq("id", user.id)
        .single();
      if (profile?.late_payment_limit_days) {
        latePaymentLimitDays = profile.late_payment_limit_days;
      }
    }

    const reminderStages = createReminderSchedule(typed.due_date, tier, latePaymentLimitDays, demandLetterOffsetDays);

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
