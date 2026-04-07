"use client";

import { cn, formatDate } from "@/lib/utils";
import type { ReminderStageRecord } from "@/types";

const STAGE_LABELS: Record<string, string> = {
  reminder_friendly: "reminder_friendly",
  reminder_firm: "reminder_firm",
  reminder_final: "reminder_final",
  late_fee_warning: "late_fee_warning",
  demand_letter: "demand_letter",
};

function getStageStatus(stage: ReminderStageRecord) {
  if (stage.is_skipped) return "skipped";
  if (stage.is_paused) return "paused";
  if (stage.sent_at) return "sent";
  return "scheduled";
}

const STATUS_STYLES = {
  scheduled: {
    dot: "bg-muted-foreground/40 border-border/60",
    tag: "border-border/60 bg-background/40 text-muted-foreground/70",
    text: "text-muted-foreground/60",
    label: "scheduled",
    line: "bg-border/40",
  },
  sent: {
    dot: "bg-tertiary border-tertiary/60",
    tag: "border-tertiary/40 bg-tertiary/10 text-tertiary",
    text: "text-tertiary/80",
    label: "sent",
    line: "bg-tertiary/40",
  },
  paused: {
    dot: "bg-amber-400 border-amber-400/60",
    tag: "border-amber-400/40 bg-amber-400/10 text-amber-500",
    text: "text-amber-500/80",
    label: "paused",
    line: "bg-amber-400/40",
  },
  skipped: {
    dot: "bg-muted-foreground/30 border-border/40",
    tag: "border-border/40 bg-background/30 text-muted-foreground/60 line-through",
    text: "text-muted-foreground/50",
    label: "skipped",
    line: "bg-border/30",
  },
};

interface ReminderTimelineProps {
  stages: ReminderStageRecord[];
}

export function ReminderTimeline({ stages }: ReminderTimelineProps) {
  if (!stages || stages.length === 0) {
    return (
      <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
        // no reminders scheduled
      </p>
    );
  }

  const sorted = [...stages].sort((a, b) => a.stage_number - b.stage_number);

  return (
    <div className="flex flex-col">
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
                  "mt-1 size-2.5 shrink-0 rounded-full border",
                  styles.dot
                )}
              />
              {!isLast && (
                <div
                  className={cn("w-px flex-1 min-h-[28px]", styles.line)}
                />
              )}
            </div>

            {/* Content */}
            <div className="pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground/90">
                  {STAGE_LABELS[stage.stage] ?? `stage_${stage.stage_number}`}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-sm border px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest",
                    styles.tag
                  )}
                >
                  {styles.label}
                </span>
              </div>
              <p
                className={cn(
                  "mt-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest",
                  styles.text
                )}
              >
                {stage.sent_at
                  ? `// sent ${formatDate(stage.sent_at)}`
                  : `// ${formatDate(stage.scheduled_for)}`}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
