import type { SupabaseClient } from "@supabase/supabase-js";
import { computePaymentScore, type PaymentScore } from "./payment-scores";

export async function getClientPaymentScores(
  supabase: SupabaseClient,
  clientIds: string[]
): Promise<Map<string, PaymentScore>> {
  if (clientIds.length === 0) return new Map();

  const [invoicesRes, demandLettersRes] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, client_id, due_date, paid_date, status")
      .in("client_id", clientIds)
      .neq("status", "draft")
      .neq("status", "cancelled"),
    supabase.from("demand_letters").select("invoice_id"),
  ]);

  const invoices = (invoicesRes.data ?? []) as { id: string; client_id: string; due_date: string; paid_date: string | null; status: string }[];
  const demandLetterIds = new Set((demandLettersRes.data ?? []).map((d: { invoice_id: string }) => d.invoice_id));

  const byClient = new Map<string, typeof invoices>();
  for (const inv of invoices) {
    if (!inv.client_id) continue;
    const existing = byClient.get(inv.client_id) ?? [];
    existing.push(inv);
    byClient.set(inv.client_id, existing);
  }

  const result = new Map<string, PaymentScore>();
  for (const clientId of clientIds) {
    const clientInvoices = byClient.get(clientId) ?? [];
    const inputs = clientInvoices.map((inv) => ({
      due_date: inv.due_date,
      paid_date: inv.paid_date,
      status: inv.status,
      max_reminder_stage: 0,
      had_demand_letter: demandLetterIds.has(inv.id),
    }));
    result.set(clientId, computePaymentScore(inputs));
  }

  return result;
}
