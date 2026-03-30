import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function log(level: string, message: string, data?: Record<string, unknown>) {
  const entry = { level, message, timestamp: new Date().toISOString(), ...data };
  if (level === "error") console.error(JSON.stringify(entry));
  else console.log(JSON.stringify(entry));
}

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
  log("info", "send-reminder-email invoked");

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const resendFrom = Deno.env.get("RESEND_FROM_EMAIL");

  log("info", "environment check", {
    hasSupabaseUrl: !!supabaseUrl,
    hasSupabaseKey: !!supabaseKey,
    hasResendKey: !!resendKey,
    hasResendFrom: !!resendFrom,
    resendFrom: resendFrom || "(not set)",
  });

  if (!supabaseUrl || !supabaseKey) {
    log("error", "missing Supabase credentials");
    return new Response(JSON.stringify({ error: "Missing Supabase credentials" }), { status: 500 });
  }

  if (!resendKey) {
    log("error", "missing RESEND_API_KEY — emails cannot be sent");
    return new Response(JSON.stringify({ error: "Missing RESEND_API_KEY" }), { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const now = new Date().toISOString();
  log("info", "querying pending reminders", { now });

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
    log("error", "failed to fetch reminders", { error: fetchError.message, code: fetchError.code });
    return new Response(JSON.stringify({ error: fetchError.message }), { status: 500 });
  }

  log("info", "pending reminders found", { count: pendingReminders?.length ?? 0 });

  if (!pendingReminders || pendingReminders.length === 0) {
    log("info", "no pending reminders — exiting");
    return new Response(JSON.stringify({ sent: 0 }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  const results: { id: string; success: boolean; error?: string }[] = [];

  for (const reminder of pendingReminders) {
    log("info", "processing reminder", {
      reminderId: reminder.id,
      invoiceId: reminder.invoice_id,
      stage: reminder.stage_number,
      scheduledFor: reminder.scheduled_for,
    });

    try {
      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .select("*, client:clients(*)")
        .eq("id", reminder.invoice_id)
        .single();

      if (invoiceError) {
        log("error", "failed to fetch invoice", { reminderId: reminder.id, invoiceId: reminder.invoice_id, error: invoiceError.message });
      }

      if (!invoice || !invoice.client) {
        log("warn", "invoice or client not found", { reminderId: reminder.id, invoiceId: reminder.invoice_id, hasInvoice: !!invoice, hasClient: !!invoice?.client });
        results.push({ id: reminder.id, success: false, error: "Invoice or client not found" });
        continue;
      }

      log("info", "invoice loaded", { invoiceNumber: invoice.invoice_number, status: invoice.status, clientEmail: invoice.client.email });

      // Skip reminders for paid or cancelled invoices
      if (invoice.status === "paid" || invoice.status === "cancelled") {
        log("info", "skipping — invoice is " + invoice.status, { reminderId: reminder.id });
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
        log("info", "stage 5 (demand_letter) — marking sent without email", { reminderId: reminder.id });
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

      const emailPayload = {
        from: resendFrom || "PayShield <noreply@payshield.app>",
        to: invoice.client.email,
        subject: `${subject} - ${senderName}`,
        html,
      };

      log("info", "sending email via Resend", { to: emailPayload.to, subject: emailPayload.subject, from: emailPayload.from });

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(emailPayload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        log("error", "Resend API error", { reminderId: reminder.id, status: res.status, error: errorText });
        results.push({ id: reminder.id, success: false, error: errorText });
        continue;
      }

      const resendResponse = await res.json();
      log("info", "email sent successfully", { reminderId: reminder.id, resendId: resendResponse.id });

      const { error: updateError } = await supabase
        .from("reminder_stages")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", reminder.id);

      if (updateError) {
        log("error", "failed to update sent_at", { reminderId: reminder.id, error: updateError.message });
      }

      results.push({ id: reminder.id, success: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      log("error", "unexpected error processing reminder", { reminderId: reminder.id, error: message });
      results.push({ id: reminder.id, success: false, error: message });
    }
  }

  const sentCount = results.filter((r) => r.success).length;
  const failedCount = results.filter((r) => !r.success).length;
  log("info", "processing complete", { total: results.length, sent: sentCount, failed: failedCount });

  if (failedCount > 0) {
    log("warn", "some reminders failed", { failures: results.filter((r) => !r.success) });
  }

  return new Response(JSON.stringify({ sent: sentCount, failed: failedCount, results }), {
    headers: { "Content-Type": "application/json" },
  });
});
