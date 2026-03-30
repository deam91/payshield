import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const STAGE_TONES: Record<number, { tone: string; subject: string }> = {
  1: { tone: "friendly", subject: "Friendly reminder: Invoice {number} is coming due" },
  2: { tone: "firm", subject: "Follow-up: Invoice {number} is past due" },
  3: { tone: "urgent", subject: "Urgent: Invoice {number} requires immediate attention" },
  4: { tone: "warning", subject: "Late fee notice: Invoice {number}" },
  5: { tone: "demand", subject: "Demand for payment: Invoice {number}" },
};

function buildReminderHtml(
  tone: string,
  invoiceNumber: string,
  amount: string,
  clientName: string,
  dueDate: string,
  paymentLink?: string
): string {
  const toneMessages: Record<string, string> = {
    friendly: `<p>Hi ${clientName},</p><p>This is a friendly reminder that invoice <strong>${invoiceNumber}</strong> for <strong>${amount}</strong> is due on <strong>${dueDate}</strong>.</p><p>If you've already sent payment, please disregard this message.</p>`,
    firm: `<p>Hi ${clientName},</p><p>Invoice <strong>${invoiceNumber}</strong> for <strong>${amount}</strong> was due on <strong>${dueDate}</strong> and remains unpaid.</p><p>Please arrange payment at your earliest convenience.</p>`,
    urgent: `<p>Hi ${clientName},</p><p>This is an urgent notice regarding invoice <strong>${invoiceNumber}</strong> for <strong>${amount}</strong>, which was due on <strong>${dueDate}</strong>.</p><p>Please make payment immediately to avoid further action.</p>`,
    warning: `<p>Hi ${clientName},</p><p>Invoice <strong>${invoiceNumber}</strong> for <strong>${amount}</strong> was due on <strong>${dueDate}</strong> and remains unpaid.</p><p>A late fee will be applied if payment is not received within the grace period. Please arrange payment immediately.</p>`,
    demand: `<p>Dear ${clientName},</p><p>A formal demand letter has been drafted regarding unpaid invoice <strong>${invoiceNumber}</strong> for <strong>${amount}</strong>, due on <strong>${dueDate}</strong>.</p><p>Please review your PayShield dashboard for details.</p>`,
  };

  const body = toneMessages[tone] || toneMessages.friendly;
  const payButton = paymentLink
    ? `<p style="margin-top:20px"><a href="${paymentLink}" style="background:#4C6FFF;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block">Pay ${amount}</a></p>`
    : "";

  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><h2>Payment Reminder</h2>${body}${payButton}<hr style="margin:24px 0;border:none;border-top:1px solid #eee"><p style="color:#999;font-size:12px">Sent via PayShield</p></div>`;
}

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const now = new Date().toISOString();

  // Fetch pending reminders that are due
  const { data: pendingReminders, error: fetchError } = await supabase
    .from("reminder_stages")
    .select("*")
    .lte("scheduled_for", now)
    .is("sent_at", null)
    .eq("is_paused", false)
    .eq("is_skipped", false)
    .limit(50);

  if (fetchError) {
    console.error("Fetch error:", fetchError.message);
    return new Response(`Fetch error: ${fetchError.message}`, { status: 500 });
  }

  if (!pendingReminders || pendingReminders.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  const results: { id: string; success: boolean; error?: string }[] = [];

  for (const reminder of pendingReminders) {
    try {
      const { data: invoice } = await supabase
        .from("invoices")
        .select("*, client:clients(*)")
        .eq("id", reminder.invoice_id)
        .single();

      if (!invoice || !invoice.client) {
        results.push({ id: reminder.id, success: false, error: "Invoice or client not found" });
        continue;
      }

      // Skip reminders for paid or cancelled invoices
      if (invoice.status === "paid" || invoice.status === "cancelled") {
        await supabase
          .from("reminder_stages")
          .update({ is_skipped: true })
          .eq("id", reminder.id);
        results.push({ id: reminder.id, success: true, error: `Skipped: invoice is ${invoice.status}` });
        continue;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("business_name, display_name")
        .eq("id", invoice.user_id)
        .single();

      // Stage 5 (demand_letter): mark as sent but don't email — user sends manually via dialog
      if (reminder.stage_number === 5) {
        await supabase
          .from("reminder_stages")
          .update({ sent_at: new Date().toISOString() })
          .eq("id", reminder.id);
        results.push({ id: reminder.id, success: true });
        continue;
      }

      const senderName = profile?.business_name || profile?.display_name || "A freelancer";
      const stageConfig = STAGE_TONES[reminder.stage_number] || STAGE_TONES[1];
      const subject = stageConfig.subject.replace("{number}", invoice.invoice_number);

      const amount = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: invoice.currency,
      }).format(invoice.amount);

      const dueDate = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(invoice.due_date));

      const html = buildReminderHtml(
        stageConfig.tone,
        invoice.invoice_number,
        amount,
        invoice.client.name,
        dueDate,
        invoice.stripe_payment_link ?? undefined
      );

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: Deno.env.get("RESEND_FROM_EMAIL") || "PayShield <noreply@payshield.app>",
          to: invoice.client.email,
          subject: `${subject} - ${senderName}`,
          html,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        results.push({ id: reminder.id, success: false, error: errorText });
        continue;
      }

      await supabase
        .from("reminder_stages")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", reminder.id);

      results.push({ id: reminder.id, success: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      results.push({ id: reminder.id, success: false, error: message });
    }
  }

  const sentCount = results.filter((r) => r.success).length;
  return new Response(JSON.stringify({ sent: sentCount, results }), {
    headers: { "Content-Type": "application/json" },
  });
});
