import { describe, it, expect } from "vitest";
import { calculateLateFee, shouldApplyLateFee } from "@/lib/late-fees";

describe("calculateLateFee", () => {
  it("calculates percentage-based late fee", () => {
    expect(calculateLateFee(1000, "percentage", 5)).toBe(50);
  });

  it("calculates flat late fee", () => {
    expect(calculateLateFee(1000, "flat", 25)).toBe(25);
  });

  it("returns 0 for zero value", () => {
    expect(calculateLateFee(1000, "percentage", 0)).toBe(0);
    expect(calculateLateFee(1000, "flat", 0)).toBe(0);
  });

  it("rounds percentage fee to 2 decimal places", () => {
    expect(calculateLateFee(333, "percentage", 7)).toBe(23.31);
  });
});

describe("shouldApplyLateFee", () => {
  it("returns true when grace period has expired", () => {
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() - 10);
    expect(shouldApplyLateFee(warningDate.toISOString(), 7)).toBe(true);
  });

  it("returns false when grace period has not expired", () => {
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() - 3);
    expect(shouldApplyLateFee(warningDate.toISOString(), 7)).toBe(false);
  });

  it("returns true on exact grace day boundary", () => {
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() - 7);
    warningDate.setHours(0, 0, 0, 0);
    expect(shouldApplyLateFee(warningDate.toISOString(), 7)).toBe(true);
  });
});
