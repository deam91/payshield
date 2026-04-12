import type { SubscriptionTier } from "@/types";

const REMINDER_STAGES = [
  { name: "reminder_friendly", tone: "warm" },
  { name: "reminder_firm", tone: "firm" },
  { name: "reminder_final", tone: "final" },
] as const;

const STAGE_CONFIG = {
  1: {
    name: "reminder_friendly",
    dayOffset: 1,
    subject: "Friendly reminder: Invoice {number} is due",
    tone: "warm",
  },
  2: {
    name: "reminder_firm",
    dayOffset: 3,
    subject: "Follow-up: Invoice {number} is 3 days overdue",
    tone: "firm",
  },
  3: {
    name: "reminder_final",
    dayOffset: 5,
    subject: "Final reminder: Invoice {number} is 5 days overdue",
    tone: "final",
  },
  4: {
    name: "late_fee_warning",
    dayOffset: 7,
    subject: "Late fee notice: Invoice {number}",
    tone: "warning",
  },
  5: {
    name: "demand_letter",
    dayOffset: 9,
    subject: "Demand for payment: Invoice {number}",
    tone: "demand",
  },
} as const;

/**
 * Create a dynamically-spaced reminder schedule.
 *
 * Free tier:  1 friendly reminder at the midpoint of the late-payment window.
 * Pro tier:   3 reminders evenly spaced within the window,
 *             + late_fee_warning at window+1,
 *             + demand_letter at window+1+demandLetterOffsetDays.
 */
export function createReminderSchedule(
  dueDate: string,
  tier: SubscriptionTier,
  latePaymentLimitDays = 14,
  demandLetterOffsetDays = 3,
) {
  const due = new Date(dueDate);
  const result: {
    stage: string;
    stage_number: number;
    scheduled_for: string;
    channel: string;
  }[] = [];

  if (tier === "free") {
    // Free: single friendly reminder at midpoint
    const dayOffset = Math.max(1, Math.round(latePaymentLimitDays / 2));
    const date = new Date(due);
    date.setDate(date.getDate() + dayOffset);
    result.push({
      stage: "reminder_friendly",
      stage_number: 1,
      scheduled_for: date.toISOString(),
      channel: "email",
    });
  } else {
    // Pro: 3 reminders evenly distributed within the window
    const reminderCount = REMINDER_STAGES.length;
    for (let i = 0; i < reminderCount; i++) {
      const dayOffset = Math.max(1, Math.round(latePaymentLimitDays * (i + 1) / (reminderCount + 1)));
      const date = new Date(due);
      date.setDate(date.getDate() + dayOffset);
      result.push({
        stage: REMINDER_STAGES[i].name,
        stage_number: i + 1,
        scheduled_for: date.toISOString(),
        channel: "email",
      });
    }

    // Late fee warning: 1 day after the window
    const lateFeeDate = new Date(due);
    lateFeeDate.setDate(lateFeeDate.getDate() + latePaymentLimitDays + 1);
    result.push({
      stage: "late_fee_warning",
      stage_number: 4,
      scheduled_for: lateFeeDate.toISOString(),
      channel: "email",
    });

    // Demand letter: after late fee warning + offset
    const demandDate = new Date(due);
    demandDate.setDate(demandDate.getDate() + latePaymentLimitDays + 1 + demandLetterOffsetDays);
    result.push({
      stage: "demand_letter",
      stage_number: 5,
      scheduled_for: demandDate.toISOString(),
      channel: "email",
    });
  }

  return result;
}

export function getReminderEmailHtml(
  tone: string,
  invoiceNumber: string,
  amount: string,
  clientName: string,
  dueDate: string
) {
  const toneMessages: Record<string, string> = {
    warm: `Hi ${clientName}, just a friendly reminder that invoice ${invoiceNumber} for ${amount} was due on ${dueDate}. If you've already sent payment, please disregard this message.`,
    firm: `Hi ${clientName}, this is a follow-up regarding invoice ${invoiceNumber} for ${amount}, which was due on ${dueDate} and is now overdue. Please arrange payment at your earliest convenience.`,
    final: `Hi ${clientName}, this is a final reminder regarding invoice ${invoiceNumber} for ${amount}, which was due on ${dueDate}. Please arrange payment promptly to avoid any further action.`,
    warning: `Hi ${clientName}, invoice ${invoiceNumber} for ${amount} was due on ${dueDate} and remains unpaid. A late fee will be applied if payment is not received within the grace period. Please arrange payment immediately.`,
    demand: `Dear ${clientName}, this is to notify you that a formal demand letter has been drafted regarding unpaid invoice ${invoiceNumber} for ${amount}, due on ${dueDate}. Please review your PayShield dashboard for details.`,
  };

  const message =
    toneMessages[tone as keyof typeof toneMessages] || toneMessages.warm;

  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><p>${message}</p><hr style="margin:24px 0;border:none;border-top:1px solid #eee"><p style="color:#999;font-size:12px">Sent via PayShield</p></div>`;
}

export { STAGE_CONFIG };
