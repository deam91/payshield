import type { SubscriptionTier } from "@/types";
import { getReminderStagesForTier } from "./tier-limits";

const STAGE_CONFIG = {
  1: {
    name: "reminder_friendly",
    dayOffset: 1,
    subject: "Friendly reminder: Invoice {number} is due",
    tone: "warm",
  },
  2: {
    name: "reminder_firm",
    dayOffset: 7,
    subject: "Follow-up: Invoice {number} is 7 days overdue",
    tone: "firm",
  },
  3: {
    name: "reminder_final",
    dayOffset: 14,
    subject: "Final reminder: Invoice {number} is 14 days overdue",
    tone: "final",
  },
} as const;

export function createReminderSchedule(
  dueDate: string,
  tier: SubscriptionTier
) {
  const due = new Date(dueDate);
  const stages = getReminderStagesForTier(tier);

  return stages.map((num) => {
    const config = STAGE_CONFIG[num as keyof typeof STAGE_CONFIG];
    const scheduledDate = new Date(due);
    scheduledDate.setDate(scheduledDate.getDate() + config.dayOffset);

    return {
      stage: config.name,
      stage_number: num,
      scheduled_for: scheduledDate.toISOString(),
      channel: "email",
    };
  });
}

export function getReminderEmailHtml(
  tone: string,
  invoiceNumber: string,
  amount: string,
  clientName: string,
  dueDate: string,
  paymentLink?: string
) {
  const toneMessages = {
    warm: `Hi ${clientName}, just a friendly reminder that invoice ${invoiceNumber} for ${amount} was due on ${dueDate}. If you've already sent payment, please disregard this message.`,
    firm: `Hi ${clientName}, this is a follow-up regarding invoice ${invoiceNumber} for ${amount}, which was due on ${dueDate} and is now overdue. Please arrange payment at your earliest convenience.`,
    final: `Hi ${clientName}, this is a final reminder regarding invoice ${invoiceNumber} for ${amount}, which was due on ${dueDate}. Please arrange payment promptly to avoid any further action.`,
  };

  const message =
    toneMessages[tone as keyof typeof toneMessages] || toneMessages.warm;

  const payButton = paymentLink
    ? `<p style="margin-top:20px"><a href="${paymentLink}" style="background:#4C6FFF;color:white;padding:12px 24px;border-radius:6px;text-decoration:none">Pay Now &mdash; ${amount}</a></p>`
    : "";

  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><p>${message}</p>${payButton}<hr style="margin:24px 0;border:none;border-top:1px solid #eee"><p style="color:#999;font-size:12px">Sent via PayShield</p></div>`;
}

export { STAGE_CONFIG };
