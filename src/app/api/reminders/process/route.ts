import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { sendEmail } from "@/lib/resend";
import { getReminderEmailHtml, STAGE_CONFIG } from "@/lib/reminders";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, Client, Profile, ReminderStageRecord } from "@/types";

function createServiceClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {},
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServiceClient();
    const now = new Date().toISOString();

    const { data: pendingReminders, error: fetchError } = await supabase
      .from("reminder_stages")
      .select("*")
      .lte("scheduled_for", now)
      .is("sent_at", null)
      .eq("is_paused", false)
      .eq("is_skipped", false)
      .limit(50);

    if (fetchError) {
      return NextResponse.json(
        { error: fetchError.message },
        { status: 500 }
      );
    }

    if (!pendingReminders || pendingReminders.length === 0) {
      return NextResponse.json({ sent: 0 });
    }

    const results: { id: string; success: boolean; error?: string }[] = [];

    for (const reminder of pendingReminders as ReminderStageRecord[]) {
      try {
        const { data: invoice } = await supabase
          .from("invoices")
          .select("*, client:clients(*)")
          .eq("id", reminder.invoice_id)
          .single();

        if (!invoice) {
          results.push({
            id: reminder.id,
            success: false,
            error: "Invoice not found",
          });
          continue;
        }

        const typed = invoice as Invoice;
        const client = typed.client as Client | undefined;

        if (!client) {
          results.push({
            id: reminder.id,
            success: false,
            error: "No client on invoice",
          });
          continue;
        }

        // Skip reminders for invoices already paid or cancelled
        if (typed.status === "paid" || typed.status === "cancelled") {
          await supabase
            .from("reminder_stages")
            .update({ is_skipped: true })
            .eq("id", reminder.id);

          results.push({
            id: reminder.id,
            success: true,
            error: `Skipped: invoice is ${typed.status}`,
          });
          continue;
        }

        // Stage 5: Mark as sent — user creates the actual demand letter via the dialog
        if (reminder.stage === "demand_letter") {
          await supabase
            .from("reminder_stages")
            .update({ sent_at: new Date().toISOString() })
            .eq("id", reminder.id);
          results.push({ id: reminder.id, success: true });
          continue;
        }

        const stageConfig =
          STAGE_CONFIG[
            reminder.stage_number as keyof typeof STAGE_CONFIG
          ];

        const subject = stageConfig.subject.replace(
          "{number}",
          typed.invoice_number
        );

        const html = getReminderEmailHtml(
          stageConfig.tone,
          typed.invoice_number,
          formatCurrency(typed.amount, typed.currency),
          client.name,
          formatDate(typed.due_date),
          typed.stripe_payment_link ?? undefined
        );

        await sendEmail({
          to: client.email,
          subject,
          html,
        });

        await supabase
          .from("reminder_stages")
          .update({ sent_at: new Date().toISOString() })
          .eq("id", reminder.id);

        results.push({ id: reminder.id, success: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unknown error";
        results.push({ id: reminder.id, success: false, error: message });
      }
    }

    const sentCount = results.filter((r) => r.success).length;
    return NextResponse.json({ sent: sentCount, results });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
