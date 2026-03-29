import { describe, it, expect } from "vitest";
import { createReminderSchedule } from "@/lib/reminders";

describe("createReminderSchedule", () => {
  it("creates 1 stage for free tier", () => {
    const stages = createReminderSchedule("2026-04-01", "free");
    expect(stages).toHaveLength(1);
    expect(stages[0].stage).toBe("reminder_friendly");
    expect(stages[0].stage_number).toBe(1);
  });

  it("creates 3 stages for pro tier", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    expect(stages).toHaveLength(3);
    expect(stages[0].stage).toBe("reminder_friendly");
    expect(stages[1].stage).toBe("reminder_firm");
    expect(stages[2].stage).toBe("reminder_final");
  });

  it("schedules correct day offsets", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    const due = new Date("2026-04-01");

    expect(new Date(stages[0].scheduled_for).getDate()).toBe(
      due.getDate() + 1
    );
    expect(new Date(stages[1].scheduled_for).getDate()).toBe(
      due.getDate() + 7
    );
    expect(new Date(stages[2].scheduled_for).getDate()).toBe(
      due.getDate() + 14
    );
  });

  it("sets channel to email for all stages", () => {
    const stages = createReminderSchedule("2026-04-01", "pro");
    stages.forEach((stage) => {
      expect(stage.channel).toBe("email");
    });
  });
});
