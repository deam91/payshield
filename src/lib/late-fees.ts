export function calculateLateFee(
  invoiceAmount: number,
  feeType: "flat" | "percentage",
  feeValue: number
): number {
  if (feeValue === 0) return 0;
  if (feeType === "flat") return feeValue;
  return Math.round(invoiceAmount * (feeValue / 100) * 100) / 100;
}

export function shouldApplyLateFee(
  warningSentAt: string,
  graceDays: number
): boolean {
  const warningDate = new Date(warningSentAt);
  const graceExpiry = new Date(warningDate);
  graceExpiry.setDate(graceExpiry.getDate() + graceDays);
  return new Date() >= graceExpiry;
}
