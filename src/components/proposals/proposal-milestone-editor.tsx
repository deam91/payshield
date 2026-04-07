"use client";

import { Input } from "@/components/ui/input";
import {
  TerminalFieldWrap,
  terminalInputClass,
} from "@/components/shared/terminal";
import type { ProposalMilestone } from "@/types";

interface ProposalMilestoneEditorProps {
  milestones: ProposalMilestone[];
  onChange: (milestones: ProposalMilestone[]) => void;
}

const emptyMilestone = (): ProposalMilestone => ({
  title: "",
  deliverable: "",
  due_date: null,
  amount: 0,
});

const fieldLabelClass =
  "font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70";
const rowCard =
  "rounded-md border border-border/60 bg-background/30 p-4 font-[family-name:var(--font-tech-mono)] space-y-3";
const destructiveActionClass =
  "inline-flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/5 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-destructive transition-all hover:bg-destructive/10";

export function ProposalMilestoneEditor({
  milestones,
  onChange,
}: ProposalMilestoneEditorProps) {
  function updateMilestone(
    index: number,
    field: keyof ProposalMilestone,
    value: string | number | null
  ) {
    const updated = milestones.map((m, i) =>
      i === index ? { ...m, [field]: value } : m
    );
    onChange(updated);
  }

  function addMilestone() {
    onChange([...milestones, emptyMilestone()]);
  }

  function removeMilestone(index: number) {
    onChange(milestones.filter((_, i) => i !== index));
  }

  const totalAmount = milestones.reduce((sum, m) => sum + (m.amount ?? 0), 0);

  return (
    <div className="space-y-3">
      {milestones.length === 0 && (
        <p className="py-6 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // no milestones yet
        </p>
      )}

      {milestones.map((milestone, index) => (
        <div key={index} className={rowCard}>
          <div className="flex items-center justify-between">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground/60">
              [#{String(index + 1).padStart(2, "0")}] milestone
            </span>
            <button
              type="button"
              onClick={() => removeMilestone(index)}
              aria-label="Remove milestone"
              className={destructiveActionClass}
            >
              $ del
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={fieldLabelClass}>$ title →</label>
              <TerminalFieldWrap>
                <Input
                  value={milestone.title}
                  onChange={(e) => updateMilestone(index, "title", e.target.value)}
                  placeholder="e.g. design_phase"
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabelClass}>$ deliverable →</label>
              <TerminalFieldWrap>
                <Input
                  value={milestone.deliverable}
                  onChange={(e) =>
                    updateMilestone(index, "deliverable", e.target.value)
                  }
                  placeholder="e.g. figma_mockups"
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabelClass}>$ due_date →</label>
              <TerminalFieldWrap>
                <Input
                  type="date"
                  value={milestone.due_date ?? ""}
                  onChange={(e) =>
                    updateMilestone(index, "due_date", e.target.value || null)
                  }
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabelClass}>$ amount_eur →</label>
              <TerminalFieldWrap>
                <Input
                  type="number"
                  min={0}
                  step={0.01}
                  value={milestone.amount}
                  onChange={(e) =>
                    updateMilestone(index, "amount", parseFloat(e.target.value) || 0)
                  }
                  placeholder="0.00"
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addMilestone}
        className="w-full rounded-md border border-dashed border-border/60 bg-background/30 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-primary/40 hover:bg-background/50 hover:text-foreground"
      >
        $ + add_milestone
      </button>

      {milestones.length > 0 && (
        <div className="flex justify-end pt-1">
          <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // total{" "}
            <span className="ml-1 text-[11px] font-semibold text-foreground">
              €{totalAmount.toLocaleString()}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
