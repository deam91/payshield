import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/sendgrid";
import { createReminderSchedule } from "@/lib/reminders";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, Client, Profile } from "@/types";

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
      .single();

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const typed = invoice as Invoice;

    if (!typed.client) {
      return NextResponse.json({ error: "Invoice has no client" }, { status: 400 });
    }

    const client = typed.client as Client;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    const typedProfile = profile as Profile | null;
    const fromEmail = typedProfile?.email ?? user.email ?? "noreply@payshield.app";
    const businessName = typedProfile?.business_name ?? "PayShield";

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">Invoice ${typed.invoice_number}</h2>
        <p>Hi ${client.name},</p>
        <p>${businessName} has sent you an invoice for <strong>${formatCurrency(typed.amount, typed.currency)}</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr>
            <td style="padding: 8px 0; color: #666;">Invoice Number</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600;">${typed.invoice_number}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Amount Due</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600;">${formatCurrency(typed.amount, typed.currency)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Due Date</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600;">${formatDate(typed.due_date)}</td>
          </tr>
        </table>
        ${typed.notes ? `<p style="color: #666; font-size: 14px;">Note: ${typed.notes}</p>` : ""}
        <p style="color: #666; font-size: 14px;">If you have any questions, please reply to this email.</p>
        <p style="margin-top: 24px; color: #999; font-size: 12px;">Sent via ${businessName}</p>
      </div>
    `;

    await sendEmail({
      to: client.email,
      from: fromEmail,
      subject: `Invoice ${typed.invoice_number} from ${businessName} - ${formatCurrency(typed.amount, typed.currency)}`,
      html,
      text: `Invoice ${typed.invoice_number} for ${formatCurrency(typed.amount, typed.currency)} due ${formatDate(typed.due_date)}.`,
    });

    const { error: updateError } = await supabase
      .from("invoices")
      .update({ status: "sent" })
      .eq("id", invoiceId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Create reminder stages based on user's subscription tier
    const tier = typedProfile?.subscription_tier ?? "free";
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
