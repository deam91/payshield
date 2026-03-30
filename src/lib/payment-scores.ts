export interface PaymentScoreInput {
  due_date: string;
  paid_date: string | null;
  status: string;
  max_reminder_stage: number;
  had_demand_letter: boolean;
}

export type ScoreLabel = "excellent" | "good" | "fair" | "poor" | "no_data";

export interface PaymentScore {
  label: ScoreLabel;
  avg_days_to_pay: number;
  on_time_rate: number;
  total_invoices: number;
  demand_letter_count: number;
}

export function computePaymentScore(invoices: PaymentScoreInput[]): PaymentScore {
  if (invoices.length < 2) {
    return { label: "no_data", avg_days_to_pay: 0, on_time_rate: 0, total_invoices: invoices.length, demand_letter_count: 0 };
  }

  const hasUnpaid = invoices.some((inv) => ["overdue", "sent", "viewed"].includes(inv.status));
  const paidInvoices = invoices.filter((inv) => inv.status === "paid" && inv.paid_date);

  if (paidInvoices.length === 0 && hasUnpaid) {
    return { label: "poor", avg_days_to_pay: 0, on_time_rate: 0, total_invoices: invoices.length, demand_letter_count: invoices.filter((i) => i.had_demand_letter).length };
  }

  const daysLate = paidInvoices.map((inv) => {
    const diff = new Date(inv.paid_date!).getTime() - new Date(inv.due_date).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  });

  const avgDays = daysLate.length > 0 ? Math.round((daysLate.reduce((s, d) => s + d, 0) / daysLate.length) * 10) / 10 : 0;

  // On-time = paid within 3 days of due date
  const onTimeCount = paidInvoices.filter((inv) => {
    const diff = new Date(inv.paid_date!).getTime() - new Date(inv.due_date).getTime();
    return diff <= 3 * 24 * 60 * 60 * 1000;
  }).length;

  const onTimeRate = Math.round((onTimeCount / invoices.length) * 100);
  const demandLetterCount = invoices.filter((i) => i.had_demand_letter).length;

  let label: ScoreLabel;
  if (hasUnpaid) label = "poor";
  else if (onTimeRate >= 90 && avgDays <= 3) label = "excellent";
  else if (onTimeRate >= 70 && avgDays <= 7) label = "good";
  else if (onTimeRate >= 50 || avgDays <= 14) label = "fair";
  else label = "poor";

  return { label, avg_days_to_pay: avgDays, on_time_rate: onTimeRate, total_invoices: invoices.length, demand_letter_count: demandLetterCount };
}
