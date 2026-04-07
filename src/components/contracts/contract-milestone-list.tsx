"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  TerminalFieldWrap,
  TerminalTextareaWrap,
  terminalInputClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";
import type { ProposalMilestone } from "@/types";

export interface ContractMilestoneListProps {
  milestones: ProposalMilestone[];
  onChange: (milestones: ProposalMilestone[]) => void;
  readOnly?: boolean;
  proposalId?: string | null;
}

const EMPTY_MILESTONE: ProposalMilestone = {
  title: "",
  deliverable: "",
  due_date: null,
  amount: 0,
};

const fieldLabelClass =
  "font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70";
const mutedMono =
  "font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70";
const rowCard =
  "rounded-md border border-border/60 bg-background/30 p-4 font-[family-name:var(--font-tech-mono)]";

const ghostActionClass =
  "inline-flex items-center gap-1 rounded-md border border-border/60 bg-background/40 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";
const primaryActionClass =
  "inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";
const destructiveActionClass =
  "inline-flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/5 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-destructive transition-all hover:bg-destructive/10";

interface MilestoneRowProps {
  milestone: ProposalMilestone;
  index: number;
  onUpdate: (index: number, updated: ProposalMilestone) => void;
  onRemove: (index: number) => void;
}

function MilestoneRow({ milestone, index, onUpdate, onRemove }: MilestoneRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProposalMilestone>({ ...milestone });

  function handleSave() {
    onUpdate(index, draft);
    setEditing(false);
  }

  function handleCancel() {
    setDraft({ ...milestone });
    setEditing(false);
  }

  if (editing) {
    return (
      <div className={`${rowCard} space-y-3`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className={fieldLabelClass}>$ title →</label>
            <TerminalFieldWrap>
              <Input
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="e.g. design_mockups"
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
                value={draft.amount}
                onChange={(e) => setDraft((d) => ({ ...d, amount: parseFloat(e.target.value) || 0 }))}
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
          <div className="space-y-1.5">
            <label className={fieldLabelClass}>$ due_date →</label>
            <TerminalFieldWrap>
              <Input
                type="date"
                value={draft.due_date ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, due_date: e.target.value || null }))}
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className={fieldLabelClass}>$ deliverable →</label>
            <TerminalTextareaWrap>
              <Textarea
                value={draft.deliverable}
                onChange={(e) => setDraft((d) => ({ ...d, deliverable: e.target.value }))}
                placeholder="what will you deliver?"
                rows={2}
                className={terminalTextareaClass}
              />
            </TerminalTextareaWrap>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={!draft.title.trim()}
            className={primaryActionClass}
          >
            $ save
          </button>
          <button type="button" onClick={handleCancel} className={ghostActionClass}>
            $ cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`${rowCard} flex items-start gap-3`}>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-[9px] uppercase tracking-widest text-muted-foreground/60">
            [#{String(index + 1).padStart(2, "0")}]
          </span>
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-foreground">
            {milestone.title}
          </span>
          {milestone.amount > 0 && (
            <span className="ml-auto shrink-0 text-[11px] font-semibold text-primary">
              €{milestone.amount.toLocaleString()}
            </span>
          )}
        </div>
        {milestone.deliverable && (
          <p className="line-clamp-2 text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // {milestone.deliverable}
          </p>
        )}
        {milestone.due_date && (
          <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // due {new Date(milestone.due_date).toLocaleDateString()}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Edit milestone"
          className={ghostActionClass}
        >
          $ edit
        </button>
        <button
          type="button"
          onClick={() => onRemove(index)}
          aria-label="Remove milestone"
          className={destructiveActionClass}
        >
          $ del
        </button>
      </div>
    </div>
  );
}

export function ContractMilestoneList({
  milestones,
  onChange,
  readOnly = false,
  proposalId,
}: ContractMilestoneListProps) {
  const [adding, setAdding] = useState(false);
  const [newMilestone, setNewMilestone] = useState<ProposalMilestone>({ ...EMPTY_MILESTONE });

  function handleUpdate(index: number, updated: ProposalMilestone) {
    const next = milestones.map((m, i) => (i === index ? updated : m));
    onChange(next);
  }

  function handleRemove(index: number) {
    onChange(milestones.filter((_, i) => i !== index));
  }

  function handleAddSave() {
    if (!newMilestone.title.trim()) return;
    onChange([...milestones, { ...newMilestone }]);
    setNewMilestone({ ...EMPTY_MILESTONE });
    setAdding(false);
  }

  const totalAmount = milestones.reduce((sum, m) => sum + (m.amount ?? 0), 0);

  return (
    <div className="space-y-3">
      {proposalId && readOnly && (
        <p className={`${mutedMono} rounded-md border border-dashed border-border/60 px-3 py-2`}>
          // milestones imported from proposal · read-only
        </p>
      )}

      {milestones.length === 0 && !adding && (
        <p className={`${mutedMono} py-6 text-center`}>// no milestones yet</p>
      )}

      {milestones.map((m, i) =>
        readOnly ? (
          <div key={i} className={`${rowCard} flex items-start gap-3`}>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2">
                <span className="text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  [#{String(i + 1).padStart(2, "0")}]
                </span>
                <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-foreground">
                  {m.title}
                </span>
                {m.amount > 0 && (
                  <span className="ml-auto shrink-0 text-[11px] font-semibold text-primary">
                    €{m.amount.toLocaleString()}
                  </span>
                )}
              </div>
              {m.deliverable && (
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // {m.deliverable}
                </p>
              )}
              {m.due_date && (
                <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // due {new Date(m.due_date).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        ) : (
          <MilestoneRow
            key={i}
            milestone={m}
            index={i}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
          />
        )
      )}

      {adding && !readOnly && (
        <div className={`${rowCard} space-y-3`}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            $ new_milestone
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={fieldLabelClass}>$ title →</label>
              <TerminalFieldWrap>
                <Input
                  value={newMilestone.title}
                  onChange={(e) => setNewMilestone((d) => ({ ...d, title: e.target.value }))}
                  placeholder="e.g. design_mockups"
                  autoFocus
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
                  value={newMilestone.amount}
                  onChange={(e) =>
                    setNewMilestone((d) => ({
                      ...d,
                      amount: parseFloat(e.target.value) || 0,
                    }))
                  }
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabelClass}>$ due_date →</label>
              <TerminalFieldWrap>
                <Input
                  type="date"
                  value={newMilestone.due_date ?? ""}
                  onChange={(e) =>
                    setNewMilestone((d) => ({ ...d, due_date: e.target.value || null }))
                  }
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className={fieldLabelClass}>$ deliverable →</label>
              <TerminalTextareaWrap>
                <Textarea
                  value={newMilestone.deliverable}
                  onChange={(e) =>
                    setNewMilestone((d) => ({ ...d, deliverable: e.target.value }))
                  }
                  placeholder="what will you deliver?"
                  rows={2}
                  className={terminalTextareaClass}
                />
              </TerminalTextareaWrap>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAddSave}
              disabled={!newMilestone.title.trim()}
              className={primaryActionClass}
            >
              $ add_milestone
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setNewMilestone({ ...EMPTY_MILESTONE });
              }}
              className={ghostActionClass}
            >
              $ cancel
            </button>
          </div>
        </div>
      )}

      {!readOnly && !adding && (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="w-full rounded-md border border-dashed border-border/60 bg-background/30 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-primary/40 hover:bg-background/50 hover:text-foreground"
        >
          $ + add_milestone
        </button>
      )}

      {milestones.length > 0 && (
        <div className="flex justify-end pt-1">
          <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // total <span className="ml-1 text-[11px] font-semibold text-foreground">
              €{totalAmount.toLocaleString()}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
