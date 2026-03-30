import { describe, it, expect } from "vitest";
import { computePaymentScore, type PaymentScoreInput } from "@/lib/payment-scores";

describe("computePaymentScore", () => {
  it("returns no_data for fewer than 2 invoices", () => {
    expect(computePaymentScore([]).label).toBe("no_data");
    expect(computePaymentScore([
      { due_date: "2026-01-01", paid_date: "2026-01-01", status: "paid", max_reminder_stage: 1, had_demand_letter: false },
    ]).label).toBe("no_data");
  });

  it("returns excellent for consistently on-time payments", () => {
    const invoices: PaymentScoreInput[] = [
      { due_date: "2026-01-15", paid_date: "2026-01-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
      { due_date: "2026-02-15", paid_date: "2026-02-16", status: "paid", max_reminder_stage: 1, had_demand_letter: false },
      { due_date: "2026-03-15", paid_date: "2026-03-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
    ];
    expect(computePaymentScore(invoices).label).toBe("excellent");
  });

  it("returns poor when there are unpaid invoices", () => {
    const invoices: PaymentScoreInput[] = [
      { due_date: "2026-01-15", paid_date: "2026-01-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
      { due_date: "2026-02-15", paid_date: null, status: "overdue", max_reminder_stage: 3, had_demand_letter: false },
    ];
    expect(computePaymentScore(invoices).label).toBe("poor");
  });

  it("includes stats in the result", () => {
    const invoices: PaymentScoreInput[] = [
      { due_date: "2026-01-15", paid_date: "2026-01-20", status: "paid", max_reminder_stage: 1, had_demand_letter: false },
      { due_date: "2026-02-15", paid_date: "2026-02-15", status: "paid", max_reminder_stage: 0, had_demand_letter: false },
    ];
    const result = computePaymentScore(invoices);
    expect(result.total_invoices).toBe(2);
    expect(result.on_time_rate).toBe(50);
    expect(result.avg_days_to_pay).toBeGreaterThanOrEqual(0);
  });
});
