import { describe, it, expect } from "vitest";
import { createReminderSchedule } from "@/lib/reminders";

describe("createReminderSchedule", () => {
  it("creates 1 stage for free tier", () => {
    const stages = createReminderSchedule("2026-04-01", "free");
    expect(stages).toHaveLength(1);
    expect(stages[0].stage).toBe("reminder_friendly");
    expect(stages[0].stage_number).toBe(1);
  });

  it("creates 5 stages for pro tier", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    expect(stages).toHaveLength(5);
    expect(stages[0].stage).toBe("reminder_friendly");
    expect(stages[1].stage).toBe("reminder_firm");
    expect(stages[2].stage).toBe("reminder_final");
    expect(stages[3].stage).toBe("late_fee_warning");
    expect(stages[4].stage).toBe("demand_letter");
  });

  it("schedules correct day offsets", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    const due = new Date("2026-04-01");

    const dayDiff = (scheduled: string) => {
      const d = new Date(scheduled);
      return Math.round((d.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    };

    expect(dayDiff(stages[0].scheduled_for)).toBe(1);
    expect(dayDiff(stages[1].scheduled_for)).toBe(7);
    expect(dayDiff(stages[2].scheduled_for)).toBe(14);
    expect(dayDiff(stages[3].scheduled_for)).toBe(21);
    expect(dayDiff(stages[4].scheduled_for)).toBe(30);
  });

  it("sets channel to email for all stages", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    stages.forEach((stage) => {
      expect(stage.channel).toBe("email");
    });
  });
});
