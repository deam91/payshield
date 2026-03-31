import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateLateFee } from "@/lib/late-fees";
import { createNotification } from "@/lib/notifications";
import type { Invoice, Profile } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [invoiceRes, profileRes] = await Promise.all([
      supabase.from("invoices").select("*").eq("id", invoiceId).single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
    ]);

    if (!invoiceRes.data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    const invoice = invoiceRes.data as Invoice;
    const profile = profileRes.data as Profile;

    if (invoice.late_fee_applied_at) {
      return NextResponse.json({ error: "Late fee already applied" }, { status: 400 });
    }

    if (invoice.status === "paid" || invoice.status === "cancelled") {
      return NextResponse.json({ error: `Cannot apply late fee to ${invoice.status} invoice` }, { status: 400 });
    }

    const lateFee = calculateLateFee(invoice.amount, profile.late_fee_type, profile.late_fee_value);

    if (lateFee === 0) {
      return NextResponse.json({ error: "Late fee value is zero" }, { status: 400 });
    }

    const { error } = await supabase
      .from("invoices")
      .update({
        late_fee_amount: lateFee,
        late_fee_applied_at: new Date().toISOString(),
        amount: invoice.amount + lateFee,
      })
      .eq("id", invoiceId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await createNotification(supabase, {
      userId: user.id,
      type: "late_fee_applied",
      title: `Late fee applied to Invoice ${invoice.invoice_number ?? invoiceId}`,
      message: `A late fee of ${lateFee} has been applied`,
      resourceType: "invoice",
      resourceId: invoiceId,
    });

    return NextResponse.json({ success: true, late_fee: lateFee });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
