import { describe, it, expect } from "vitest";
import { formatCurrency, generateInvoiceNumber, daysOverdue, calculateLineItemsTotal } from "@/lib/utils";

describe("formatCurrency", () => {
  it("formats USD correctly", () => {
    expect(formatCurrency(1500)).toBe("$1,500.00");
    expect(formatCurrency(0)).toBe("$0.00");
  });
});
describe("generateInvoiceNumber", () => {
  it("generates padded numbers", () => {
    expect(generateInvoiceNumber("INV", 1)).toBe("INV-0001");
    expect(generateInvoiceNumber("INV", 42)).toBe("INV-0042");
  });
});
describe("daysOverdue", () => {
  it("returns 0 for future dates", () => {
    const future = new Date(); future.setDate(future.getDate() + 5);
    expect(daysOverdue(future.toISOString())).toBe(0);
  });
  it("returns positive for past dates", () => {
    const past = new Date();
    past.setDate(past.getDate() - 10);
    past.setHours(0, 0, 0, 0);
    const result = daysOverdue(past.toISOString());
    expect(result).toBeGreaterThanOrEqual(10);
    expect(result).toBeLessThanOrEqual(11);
  });
});
describe("calculateLineItemsTotal", () => {
  it("sums line items", () => {
    expect(calculateLineItemsTotal([{quantity:2,rate:50},{quantity:1,rate:100}])).toBe(200);
  });
  it("returns 0 for empty", () => { expect(calculateLineItemsTotal([])).toBe(0); });
});
