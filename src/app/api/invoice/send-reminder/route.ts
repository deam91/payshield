import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/resend";
import { createNotification } from "@/lib/notifications";
import { getReminderEmailHtml, STAGE_CONFIG } from "@/lib/reminders";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, Client, Profile, ReminderStageRecord } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Find next pending reminder for this invoice
    const { data: nextReminder, error: reminderError } = await supabase
      .from("reminder_stages")
      .select("*")
      .eq("invoice_id", invoiceId)
      .is("sent_at", null)
      .eq("is_paused", false)
      .eq("is_skipped", false)
      .order("stage_number", { ascending: true })
      .limit(1)
      .single();

    if (reminderError || !nextReminder) {
      return NextResponse.json({ error: "No pending reminders for this invoice" }, { status: 404 });
    }

    const reminder = nextReminder as ReminderStageRecord;

    // Fetch invoice + client + profile
    const [invoiceRes, profileRes] = await Promise.all([
      supabase.from("invoices").select("*, client:clients(*)").eq("id", invoiceId).eq("user_id", user.id).single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
    ]);

    if (!invoiceRes.data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    const invoice = invoiceRes.data as Invoice;
    const client = invoice.client as Client | undefined;
    const profile = profileRes.data as Profile | null;

    if (!client) return NextResponse.json({ error: "No client on invoice" }, { status: 400 });

    if (invoice.status === "paid" || invoice.status === "cancelled") {
      // Skip this and all remaining reminders
      await supabase
        .from("reminder_stages")
        .update({ is_skipped: true })
        .eq("invoice_id", invoiceId)
        .is("sent_at", null);
      return NextResponse.json({ error: `Invoice is ${invoice.status}` }, { status: 400 });
    }

    // Stage 5 (demand_letter): mark as sent but don't email
    if (reminder.stage === "demand_letter") {
      await supabase
        .from("reminder_stages")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", reminder.id);
      return NextResponse.json({ success: true, stage_number: reminder.stage_number, stage_name: reminder.stage });
    }

    // Build and send email
    const stageConfig = STAGE_CONFIG[reminder.stage_number as keyof typeof STAGE_CONFIG];
    const subject = stageConfig.subject.replace("{number}", invoice.invoice_number);
    const senderName = profile?.business_name || profile?.display_name || "A freelancer";

    const html = getReminderEmailHtml(
      stageConfig.tone,
      invoice.invoice_number,
      formatCurrency(invoice.amount, invoice.currency),
      client.name,
      formatDate(invoice.due_date)
    );

    await sendEmail({
      to: client.email,
      subject: `${subject} - ${senderName}`,
      html,
    });

    // Mark as sent
    await supabase
      .from("reminder_stages")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", reminder.id);

    await createNotification(supabase, {
      userId: user.id,
      type: "reminder_sent",
      title: `Reminder sent for Invoice ${invoice.invoice_number}`,
      message: `Stage ${reminder.stage_number} reminder sent to ${client.name}`,
      resourceType: "invoice",
      resourceId: invoiceId,
    });

    return NextResponse.json({ success: true, stage_number: reminder.stage_number, stage_name: reminder.stage });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
