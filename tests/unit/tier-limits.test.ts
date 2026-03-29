import { describe, it, expect } from "vitest";
import { canCreateInvoice, canCreateContract, canCreateProject, canCreateExpense, canUseReminderStage, getReminderStagesForTier } from "@/lib/tier-limits";

describe("tier-limits", () => {
  describe("free tier", () => {
    it("allows 3 invoices per month", () => {
      expect(canCreateInvoice("free", 2)).toBe(true);
      expect(canCreateInvoice("free", 3)).toBe(false);
    });
    it("allows 1 contract per month", () => {
      expect(canCreateContract("free", 0)).toBe(true);
      expect(canCreateContract("free", 1)).toBe(false);
    });
    it("allows 3 projects", () => {
      expect(canCreateProject("free", 2)).toBe(true);
      expect(canCreateProject("free", 3)).toBe(false);
    });
    it("allows 10 expenses per month", () => {
      expect(canCreateExpense("free", 9)).toBe(true);
      expect(canCreateExpense("free", 10)).toBe(false);
    });
    it("allows only stage 1 reminders", () => {
      expect(canUseReminderStage("free", 1)).toBe(true);
      expect(canUseReminderStage("free", 2)).toBe(false);
    });
    it("returns only 1 reminder stage", () => {
      expect(getReminderStagesForTier("free")).toEqual([1]);
    });
  });
  describe("pro tier", () => {
    it("allows unlimited invoices", () => { expect(canCreateInvoice("pro", 999)).toBe(true); });
    it("allows unlimited contracts", () => { expect(canCreateContract("pro", 999)).toBe(true); });
    it("allows unlimited projects", () => { expect(canCreateProject("pro", 999)).toBe(true); });
    it("allows unlimited expenses", () => { expect(canCreateExpense("pro", 999)).toBe(true); });
    it("allows all 3 reminder stages", () => {
      expect(canUseReminderStage("pro", 1)).toBe(true);
      expect(canUseReminderStage("pro", 2)).toBe(true);
      expect(canUseReminderStage("pro", 3)).toBe(true);
    });
    it("returns all 3 reminder stages", () => { expect(getReminderStagesForTier("pro")).toEqual([1, 2, 3]); });
  });
});
