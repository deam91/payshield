import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createReminderSchedule } from "@/lib/reminders";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/resend";
import {
  paymentFailedEmail,
  cardExpiringEmail,
} from "@/lib/emails/billing-recovery";
import { captureServer } from "@/lib/posthog-server";
import type Stripe from "stripe";

// Resolve the user owning a given Stripe customer, plus the email + portal
// link we need for billing-recovery messages. Webhooks are async so we keep
// this a single round-trip helper.
async function lookupCustomer(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  customerId: string
): Promise<{ userId: string; email: string | null } | null> {
  const { data } = await supabase
    .from("subscription_details")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .single();
  if (!data?.user_id) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", data.user_id)
    .single();
  return { userId: data.user_id, email: profile?.email ?? null };
}

async function createBillingPortalUrl(customerId: string): Promise<string> {
  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${appUrl}/settings`,
  });
  return session.url;
}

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

      const ctx = await lookupCustomer(supabase, customerId);
      if (ctx?.userId) {
        await captureServer("subscription_cancelled", ctx.userId, {
          stripe_subscription_id: subscription.id,
          stripe_customer_id: customerId,
          cancellation_reason: subscription.cancellation_details?.reason ?? null,
          cancellation_feedback:
            subscription.cancellation_details?.feedback ?? null,
          cancellation_comment:
            subscription.cancellation_details?.comment ?? null,
          canceled_at: subscription.canceled_at
            ? new Date(subscription.canceled_at * 1000).toISOString()
            : null,
        });
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId =
        typeof invoice.customer === "string"
          ? invoice.customer
          : invoice.customer?.id;
      if (!customerId) break;

      const ctx = await lookupCustomer(supabase, customerId);
      if (!ctx?.email) break;

      const portalUrl = await createBillingPortalUrl(customerId);
      const amount = invoice.amount_due
        ? new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: (invoice.currency ?? "usd").toUpperCase(),
          }).format(invoice.amount_due / 100)
        : undefined;
      const nextAttemptAt = invoice.next_payment_attempt
        ? new Date(invoice.next_payment_attempt * 1000).toLocaleDateString(
            "en-US",
            { month: "short", day: "numeric" }
          )
        : null;

      const email = paymentFailedEmail({
        portalUrl,
        amount,
        attemptCount: invoice.attempt_count ?? 1,
        nextAttemptAt,
      });
      sendEmail({
        to: ctx.email,
        subject: email.subject,
        html: email.html,
      }).catch(() => {});

      await captureServer("payment_failed", ctx.userId, {
        stripe_invoice_id: invoice.id,
        attempt_count: invoice.attempt_count,
        amount_due: invoice.amount_due,
        currency: invoice.currency,
      });
      break;
    }

    case "customer.source.expiring": {
      const source = event.data.object as Stripe.Card;
      const customerId =
        typeof source.customer === "string"
          ? source.customer
          : source.customer?.id;
      if (!customerId) break;

      const ctx = await lookupCustomer(supabase, customerId);
      if (!ctx?.email) break;

      const portalUrl = await createBillingPortalUrl(customerId);
      const email = cardExpiringEmail({
        portalUrl,
        last4: source.last4,
        brand: source.brand,
        expMonth: source.exp_month,
        expYear: source.exp_year,
      });
      sendEmail({
        to: ctx.email,
        subject: email.subject,
        html: email.html,
      }).catch(() => {});

      await captureServer("card_expiring_alert_sent", ctx.userId, {
        last4: source.last4,
        brand: source.brand,
        exp_month: source.exp_month,
        exp_year: source.exp_year,
      });
      break;
    }

  }

  return NextResponse.json({ received: true });
}
