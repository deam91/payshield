import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createReminderSchedule } from "@/lib/reminders";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type Stripe from "stripe";

// Use service role client for webhook handlers (no user session)
function getSupabaseAdmin() {
  return createAdminClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY
  );
}

async function backfillReminderStages(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  userId: string
) {
  // Get all non-paid/non-cancelled invoices that have been sent
  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, due_date, contract_id")
    .eq("user_id", userId)
    .not("status", "in", '("draft","paid","cancelled")');

  if (!invoices?.length) return;

  // Get profile-level default
  const { data: profile } = await supabase
    .from("profiles")
    .select("late_payment_limit_days")
    .eq("id", userId)
    .single();
  const profileLimit = profile?.late_payment_limit_days ?? 14;

  for (const invoice of invoices) {
    // Resolve late payment config
    let latePaymentLimitDays = profileLimit;
    let demandLetterOffsetDays = 3;

    if (invoice.contract_id) {
      const { data: cd } = await supabase
        .from("contract_details")
        .select("late_payment_limit_days, demand_letter_offset_days")
        .eq("contract_id", invoice.contract_id)
        .single();
      if (cd) {
        latePaymentLimitDays = cd.late_payment_limit_days;
        demandLetterOffsetDays = cd.demand_letter_offset_days;
      }
    }

    // Get existing reminder stages for this invoice
    const { data: existing } = await supabase
      .from("reminder_stages")
      .select("stage_number")
      .eq("invoice_id", invoice.id);

    const existingStageNumbers = new Set(
      (existing ?? []).map((r) => r.stage_number)
    );

    // Generate full pro schedule and insert only missing stages
    const fullSchedule = createReminderSchedule(invoice.due_date, "pro", latePaymentLimitDays, demandLetterOffsetDays);
    const missing = fullSchedule.filter(
      (s) => !existingStageNumbers.has(s.stage_number)
    );

    if (missing.length > 0) {
      await supabase.from("reminder_stages").insert(
        missing.map((stage) => ({
          invoice_id: invoice.id,
          stage: stage.stage,
          stage_number: stage.stage_number,
          scheduled_for: stage.scheduled_for,
          channel: stage.channel,
          is_paused: false,
          is_skipped: false,
        }))
      );
    }
  }
}

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata ?? {};

      // Subscription checkout: upgrade user to pro
      if (metadata.subscription === "true" && metadata.user_id) {
        await supabase
          .from("subscription_details")
          .update({
            subscription_tier: "pro",
            stripe_customer_id: session.customer as string,
          })
          .eq("user_id", metadata.user_id);

        // Backfill reminder stages for non-paid invoices that are missing pro stages
        await backfillReminderStages(supabase, metadata.user_id);
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;

      // Downgrade user back to free
      await supabase
        .from("subscription_details")
        .update({ subscription_tier: "free" })
        .eq("stripe_customer_id", customerId);
      break;
    }

  }

  return NextResponse.json({ received: true });
}
