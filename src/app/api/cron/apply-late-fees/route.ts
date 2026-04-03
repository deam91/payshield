import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { calculateLateFee, shouldApplyLateFee } from "@/lib/late-fees";

function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();

  // Find overdue invoices without late fees applied
  const { data: invoices, error: invoicesErr } = await supabase
    .from("invoices")
    .select("id, amount, user_id")
    .eq("status", "overdue");

  if (invoicesErr || !invoices?.length) {
    return NextResponse.json({ applied: 0, message: invoicesErr?.message ?? "No eligible invoices" });
  }

  const allInvoiceIds = invoices.map((i) => i.id);

  // Filter out invoices that already have late fees applied (now on invoice_metrics)
  const { data: metricsRows } = await supabase
    .from("invoice_metrics")
    .select("invoice_id, late_fee_applied_at")
    .in("invoice_id", allInvoiceIds);

  const alreadyApplied = new Set(
    (metricsRows ?? []).filter((m) => m.late_fee_applied_at).map((m) => m.invoice_id)
  );
  const eligibleForFee = invoices.filter((i) => !alreadyApplied.has(i.id));

  if (!eligibleForFee.length) {
    return NextResponse.json({ applied: 0, message: "No eligible invoices without late fees" });
  }

  // Find invoices that have a late_fee_warning reminder sent
  const invoiceIds = eligibleForFee.map((i) => i.id);
  const { data: warnings } = await supabase
    .from("reminder_stages")
    .select("invoice_id, sent_at")
    .in("invoice_id", invoiceIds)
    .eq("stage", "late_fee_warning")
    .not("sent_at", "is", null);

  if (!warnings?.length) {
    return NextResponse.json({ applied: 0, message: "No invoices with late fee warning sent" });
  }

  const warningMap = new Map(warnings.map((w) => [w.invoice_id, w.sent_at!]));
  const eligibleInvoices = eligibleForFee.filter((i) => warningMap.has(i.id));

  // Get unique user IDs to load profiles
  const userIds = [...new Set(eligibleInvoices.map((i) => i.user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, late_fee_type, late_fee_value, late_fee_grace_days")
    .in("id", userIds);

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, p])
  );

  let applied = 0;
  const results: { invoiceId: string; fee: number }[] = [];

  for (const invoice of eligibleInvoices) {
    const profile = profileMap.get(invoice.user_id);
    if (!profile || !profile.late_fee_value) continue;

    const warningSentAt = warningMap.get(invoice.id)!;
    if (!shouldApplyLateFee(warningSentAt, profile.late_fee_grace_days ?? 7)) continue;

    const fee = calculateLateFee(invoice.amount, profile.late_fee_type ?? "percentage", profile.late_fee_value);
    if (fee === 0) continue;

    const [{ error: invErr }, { error: metErr }] = await Promise.all([
      supabase.from("invoices").update({ amount: invoice.amount + fee }).eq("id", invoice.id),
      supabase.from("invoice_metrics").update({
        late_fee_amount: fee,
        late_fee_applied_at: new Date().toISOString(),
      }).eq("invoice_id", invoice.id),
    ]);
    const error = metErr;

    if (!error) {
      applied++;
      results.push({ invoiceId: invoice.id, fee });
    }
  }

  return NextResponse.json({ applied, results });
}
