import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type Stripe from "stripe";

// Use service role client for webhook handlers (no user session)
function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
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
      process.env.STRIPE_WEBHOOK_SECRET!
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
          .from("profiles")
          .update({
            subscription_tier: "pro",
            stripe_customer_id: session.customer as string,
          })
          .eq("id", metadata.user_id);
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
        .from("profiles")
        .update({ subscription_tier: "free" })
        .eq("stripe_customer_id", customerId);
      break;
    }

    case "payment_intent.succeeded": {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const invoiceId = paymentIntent.metadata?.invoice_id;

      if (invoiceId) {
        // Mark invoice as paid
        await supabase
          .from("invoices")
          .update({
            status: "paid",
            paid_date: new Date().toISOString().split("T")[0],
          })
          .eq("id", invoiceId);

        // Skip pending reminders
        await supabase
          .from("reminder_stages")
          .update({ is_skipped: true })
          .eq("invoice_id", invoiceId)
          .is("sent_at", null);
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
