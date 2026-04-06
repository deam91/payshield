import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUseReminderStage } from "@/lib/tier-limits";
import { STAGE_CONFIG } from "@/lib/reminders";
import type { SubscriptionTier } from "@/types";


export async function POST(request: Request) {
  try {
    const { invoiceId, stageNumber } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (stageNumber < 1 || stageNumber > 5) {
      return NextResponse.json({ error: "Invalid stage number" }, { status: 400 });
    }

    const { data: sub } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((sub as { subscription_tier: string } | null)?.subscription_tier ?? "free") as SubscriptionTier;

    if (!canUseReminderStage(tier, stageNumber)) {
      return NextResponse.json({ error: "Upgrade to Pro to use this escalation stage" }, { status: 403 });
    }

    const { data: invoice } = await supabase
      .from("invoices")
      .select("id, status")
      .eq("id", invoiceId)
      .eq("user_id", user.id)
      .single();

    if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    if (invoice.status === "paid" || invoice.status === "cancelled") {
      return NextResponse.json({ error: `Cannot escalate ${invoice.status} invoice` }, { status: 400 });
    }

    // Skip all pending stages before the target stage
    await supabase
      .from("reminder_stages")
      .update({ is_skipped: true })
      .eq("invoice_id", invoiceId)
      .is("sent_at", null)
      .lt("stage_number", stageNumber);

    // Check if target stage already exists
    const { data: existingStage } = await supabase
      .from("reminder_stages")
      .select("id")
      .eq("invoice_id", invoiceId)
      .eq("stage_number", stageNumber)
      .single();

    const config = STAGE_CONFIG[stageNumber as keyof typeof STAGE_CONFIG];

    if (existingStage) {
      await supabase
        .from("reminder_stages")
        .update({ scheduled_for: new Date().toISOString(), is_paused: false, is_skipped: false })
        .eq("id", existingStage.id);
    } else {
      await supabase.from("reminder_stages").insert({
        invoice_id: invoiceId,
        stage: config.name,
        stage_number: stageNumber,
        scheduled_for: new Date().toISOString(),
        channel: "email",
        is_paused: false,
        is_skipped: false,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
