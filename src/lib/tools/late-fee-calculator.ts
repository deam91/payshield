/**
 * Statutory late-payment interest calculator for the public /tools page.
 *
 * Rates verified 2026-04-08. Update RATES.lastUpdated when refreshing.
 *
 * Sources:
 *  - EU Directive 2011/7/EU on combating late payment in commercial transactions
 *    Reference rate = ECB main refinancing rate; statutory margin = 8.00%.
 *    Recovery cost = €40 fixed per invoice.
 *  - UK Late Payment of Commercial Debts (Interest) Act 1998
 *    Reference rate = BoE base rate; statutory margin = 8.00%.
 *    Compensation = £40 (<£1k) / £70 (£1k–£10k) / £100 (≥£10k).
 *  - US: no federal statute for B2B; common contractual rate is 1.5%/month
 *    (18% APR). Many states cap usury — verify locally.
 */

export type Jurisdiction = "eu" | "uk" | "us" | "custom";

interface JurisdictionInfo {
  key: Jurisdiction;
  label: string;
  statutoryMargin: number; // percentage points above reference rate
  referenceRate: number; // central bank rate (%)
  recoveryFee: (principal: number) => number;
  recoveryCurrencySymbol: string;
  notes: string;
}

export const RATES = {
  lastUpdated: "2026-04-08",
  // ECB main refinancing rate held at 2.15% by the Governing Council on 2026-03-19.
  // Verify next on ECB decision date before PH launch.
  ecbMainRate: 2.15,
  // BoE base rate held at 3.75% by the MPC on 2026-03-18.
  // Next MPC decision 2026-04-30 — re-verify after that.
  boeBaseRate: 3.75,
  usCommonMonthly: 1.5,
} as const;

const EU_INFO: JurisdictionInfo = {
  key: "eu",
  label: "EU (Directive 2011/7)",
  statutoryMargin: 8.0,
  referenceRate: RATES.ecbMainRate,
  recoveryFee: () => 40,
  recoveryCurrencySymbol: "€",
  notes:
    "B2B only. Statutory rate = ECB main refinancing rate + 8 percentage points. Plus a fixed €40 recovery cost per invoice.",
};

const UK_INFO: JurisdictionInfo = {
  key: "uk",
  label: "UK (Late Payment of Commercial Debts Act 1998)",
  statutoryMargin: 8.0,
  referenceRate: RATES.boeBaseRate,
  recoveryFee: (principal) => {
    if (principal < 1000) return 40;
    if (principal < 10000) return 70;
    return 100;
  },
  recoveryCurrencySymbol: "£",
  notes:
    "B2B only. Statutory rate = BoE base rate + 8 percentage points. Plus a tiered compensation fee (£40 / £70 / £100).",
};

const US_INFO: JurisdictionInfo = {
  key: "us",
  label: "US (common 1.5% / month)",
  statutoryMargin: 0,
  referenceRate: RATES.usCommonMonthly * 12,
  recoveryFee: () => 0,
  recoveryCurrencySymbol: "$",
  notes:
    "No federal statute for B2B. 1.5% / month (≈18% APR) is the common contractual rate. State usury caps may apply — verify locally.",
};

export const JURISDICTIONS: Record<Jurisdiction, JurisdictionInfo> = {
  eu: EU_INFO,
  uk: UK_INFO,
  us: US_INFO,
  custom: {
    key: "custom",
    label: "Custom rate",
    statutoryMargin: 0,
    referenceRate: 0,
    recoveryFee: () => 0,
    recoveryCurrencySymbol: "",
    notes: "Use your contracted late-payment rate.",
  },
};

export interface LateFeeInput {
  jurisdiction: Jurisdiction;
  principal: number;
  daysOverdue: number;
  /** Required only when jurisdiction = "custom" */
  customAnnualRate?: number;
  /** When true, computes daily compounding instead of simple interest. */
  compounding?: boolean;
}

export interface LateFeeResult {
  principal: number;
  daysOverdue: number;
  annualRate: number;
  interestAmount: number;
  recoveryFee: number;
  totalOwed: number;
  jurisdictionLabel: string;
  notes: string;
  breakdown: { label: string; value: number }[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateStatutoryLateFee(input: LateFeeInput): LateFeeResult {
  const { jurisdiction, principal, daysOverdue, customAnnualRate, compounding } = input;
  const info = JURISDICTIONS[jurisdiction];

  const annualRate =
    jurisdiction === "custom"
      ? Math.max(0, customAnnualRate ?? 0)
      : info.referenceRate + info.statutoryMargin;

  const dailyRate = annualRate / 100 / 365;

  const interestAmount = compounding
    ? round2(principal * (Math.pow(1 + dailyRate, daysOverdue) - 1))
    : round2(principal * dailyRate * daysOverdue);

  const recoveryFee = info.recoveryFee(principal);
  const totalOwed = round2(principal + interestAmount + recoveryFee);

  return {
    principal: round2(principal),
    daysOverdue,
    annualRate: round2(annualRate),
    interestAmount,
    recoveryFee,
    totalOwed,
    jurisdictionLabel: info.label,
    notes: info.notes,
    breakdown: [
      { label: "Original invoice", value: round2(principal) },
      { label: `Interest (${round2(annualRate)}% APR × ${daysOverdue} days)`, value: interestAmount },
      ...(recoveryFee > 0 ? [{ label: "Statutory recovery fee", value: recoveryFee }] : []),
      { label: "Total now owed", value: totalOwed },
    ],
  };
}
