import { describe, it, expect } from "vitest";
import type { ReminderStage, DemandLetter } from "@/types";

describe("extended types", () => {
  it("ReminderStage includes new stages", () => {
    const stages: ReminderStage[] = [
      "reminder_friendly",
      "reminder_firm",
      "reminder_final",
      "late_fee_warning",
      "demand_letter",
    ];
    expect(stages).toHaveLength(5);
  });

  it("DemandLetter type has required fields", () => {
    const letter: DemandLetter = {
      id: "test",
      invoice_id: "inv-1",
      user_id: "user-1",
      template_used: "standard",
      content_html: "<p>Test</p>",
      sent_via: "email",
      sent_at: "2026-04-01T00:00:00Z",
      created_at: "2026-04-01T00:00:00Z",
    };
    expect(letter.template_used).toBe("standard");
  });
});
