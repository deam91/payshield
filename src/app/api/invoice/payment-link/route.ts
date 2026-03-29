import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import type { Invoice } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json(
        { error: "invoiceId is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: invoice, error: fetchError } = await supabase
      .from("invoices")
      .select("*, client:clients(*)")
      .eq("id", invoiceId)
      .single();

    if (fetchError || !invoice) {
      return NextResponse.json(
        { error: "Invoice not found" },
        { status: 404 }
      );
    }

    const typed = invoice as Invoice;

    const stripe = getStripe();

    // Create a Stripe Payment Link via a Price + Payment Link
    const price = await stripe.prices.create({
      unit_amount: Math.round(typed.amount * 100),
      currency: typed.currency.toLowerCase(),
      product_data: {
        name: `Invoice ${typed.invoice_number}`,
      },
    });

    const paymentLink = await stripe.paymentLinks.create({
      line_items: [{ price: price.id, quantity: 1 }],
      metadata: {
        invoice_id: typed.id,
        user_id: user.id,
      },
      after_completion: {
        type: "redirect",
        redirect: {
          url: `${process.env.NEXT_PUBLIC_APP_URL}/invoices/${typed.id}?paid=true`,
        },
      },
    });

    // Save the payment link URL on the invoice
    const { error: updateError } = await supabase
      .from("invoices")
      .update({ stripe_payment_link: paymentLink.url })
      .eq("id", invoiceId);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: paymentLink.url });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
