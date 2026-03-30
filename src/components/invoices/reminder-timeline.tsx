"use client";

import { cn, formatDate } from "@/lib/utils";
import type { ReminderStageRecord } from "@/types";

const STAGE_LABELS: Record<string, string> = {
  reminder_friendly: "Friendly Reminder",
  reminder_firm: "Firm Follow-up",
  reminder_final: "Final Notice",
  late_fee_warning: "Late Fee Warning",
  demand_letter: "Demand Letter",
};

function getStageStatus(stage: ReminderStageRecord) {
  if (stage.is_skipped) return "skipped";
  if (stage.is_paused) return "paused";
  if (stage.sent_at) return "sent";
  return "scheduled";
}

const STATUS_STYLES = {
  scheduled: {
    dot: "bg-outline-variant",
    text: "text-muted-foreground",
    label: "Scheduled",
  },
  sent: {
    dot: "bg-tertiary",
    text: "text-tertiary",
    label: "Sent",
  },
  paused: {
    dot: "bg-amber-400",
    text: "text-amber-400",
    label: "Paused",
  },
  skipped: {
    dot: "bg-muted",
    text: "text-muted-foreground/60",
    label: "Skipped",
  },
};

interface ReminderTimelineProps {
  stages: ReminderStageRecord[];
}

export function ReminderTimeline({ stages }: ReminderTimelineProps) {
  if (!stages || stages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No reminders scheduled.
      </p>
    );
  }

  const sorted = [...stages].sort(
    (a, b) => a.stage_number - b.stage_number
  );

  return (
    <div className="space-y-0">
      {sorted.map((stage, idx) => {
        const status = getStageStatus(stage);
        const styles = STATUS_STYLES[status];
        const isLast = idx === sorted.length - 1;

        return (
          <div key={stage.id} className="flex gap-3">
            {/* Timeline line + dot */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "h-3 w-3 rounded-full mt-1 shrink-0",
                  styles.dot
                )}
              />
              {!isLast && (
                <div className="w-px flex-1 bg-border min-h-[32px]" />
              )}
            </div>

            {/* Content */}
            <div className="pb-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {STAGE_LABELS[stage.stage] ??
                    `Stage ${stage.stage_number}`}
                </span>
                <span
                  className={cn(
                    "text-xs font-medium px-1.5 py-0.5 rounded",
                    status === "sent" && "bg-tertiary/20 text-tertiary",
                    status === "paused" && "bg-amber-500/20 text-amber-400",
                    status === "skipped" && "bg-muted text-muted-foreground/60",
                    status === "scheduled" && "bg-muted text-muted-foreground"
                  )}
                >
                  {styles.label}
                </span>
              </div>
              <p className={cn("text-xs mt-0.5", styles.text)}>
                {stage.sent_at
                  ? `Sent ${formatDate(stage.sent_at)}`
                  : formatDate(stage.scheduled_for)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
