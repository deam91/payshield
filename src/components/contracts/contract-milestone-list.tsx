"use client";

import { useState } from "react";
import { PlusIcon, TrashIcon, PencilSquareIcon, CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
      <div className="rounded-xl border bg-surface-low p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`m-title-${index}`} className="text-xs">Title</Label>
            <Input
              id={`m-title-${index}`}
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="e.g. Design mockups"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`m-amount-${index}`} className="text-xs">Amount (€)</Label>
            <Input
              id={`m-amount-${index}`}
              type="number"
              min={0}
              step={0.01}
              value={draft.amount}
              onChange={(e) => setDraft((d) => ({ ...d, amount: parseFloat(e.target.value) || 0 }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`m-due-${index}`} className="text-xs">Due date</Label>
            <Input
              id={`m-due-${index}`}
              type="date"
              value={draft.due_date ?? ""}
              onChange={(e) => setDraft((d) => ({ ...d, due_date: e.target.value || null }))}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`m-deliverable-${index}`} className="text-xs">Deliverable description</Label>
            <Textarea
              id={`m-deliverable-${index}`}
              value={draft.deliverable}
              onChange={(e) => setDraft((d) => ({ ...d, deliverable: e.target.value }))}
              placeholder="What will you deliver?"
              rows={2}
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={handleSave} disabled={!draft.title.trim()}>
            <CheckIcon className="size-3.5" data-icon="inline-start" />
            Save
          </Button>
          <Button size="sm" variant="outline" onClick={handleCancel}>
            <XMarkIcon className="size-3.5" data-icon="inline-start" />
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border bg-surface-low p-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-medium text-muted-foreground">
            #{index + 1}
          </span>
          <span className="text-sm font-medium truncate">{milestone.title}</span>
          {milestone.amount > 0 && (
            <span className="ml-auto text-sm font-semibold text-foreground shrink-0">
              €{milestone.amount.toLocaleString()}
            </span>
          )}
        </div>
        {milestone.deliverable && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {milestone.deliverable}
          </p>
        )}
        {milestone.due_date && (
          <p className="mt-1 text-xs text-muted-foreground">
            Due: {new Date(milestone.due_date).toLocaleDateString()}
          </p>
        )}
      </div>
      <div className="flex gap-1 shrink-0">
        <Button
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0"
          onClick={() => setEditing(true)}
          aria-label="Edit milestone"
        >
          <PencilSquareIcon className="size-3.5" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
          onClick={() => onRemove(index)}
          aria-label="Remove milestone"
        >
          <TrashIcon className="size-3.5" />
        </Button>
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
        <p className="text-xs text-muted-foreground rounded-lg border border-dashed border-border px-3 py-2">
          Milestones imported from proposal. They are read-only on this contract.
        </p>
      )}

      {milestones.length === 0 && !adding && (
        <p className="text-sm text-muted-foreground text-center py-6">
          No milestones yet.{" "}
          {!readOnly && (
            <button
              type="button"
              className="text-primary underline underline-offset-2"
              onClick={() => setAdding(true)}
            >
              Add one
            </button>
          )}
        </p>
      )}

      {milestones.map((m, i) =>
        readOnly ? (
          <div
            key={i}
            className="flex items-start gap-3 rounded-xl border bg-surface-low p-4"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-medium text-muted-foreground">
                  #{i + 1}
                </span>
                <span className="text-sm font-medium truncate">{m.title}</span>
                {m.amount > 0 && (
                  <span className="ml-auto text-sm font-semibold shrink-0">
                    €{m.amount.toLocaleString()}
                  </span>
                )}
              </div>
              {m.deliverable && (
                <p className="text-xs text-muted-foreground">{m.deliverable}</p>
              )}
              {m.due_date && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Due: {new Date(m.due_date).toLocaleDateString()}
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
        <div className="rounded-xl border bg-surface-low p-4 space-y-3">
          <p className="text-sm font-medium">New milestone</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Title</Label>
              <Input
                value={newMilestone.title}
                onChange={(e) =>
                  setNewMilestone((d) => ({ ...d, title: e.target.value }))
                }
                placeholder="e.g. Design mockups"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Amount (€)</Label>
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
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Due date</Label>
              <Input
                type="date"
                value={newMilestone.due_date ?? ""}
                onChange={(e) =>
                  setNewMilestone((d) => ({
                    ...d,
                    due_date: e.target.value || null,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">Deliverable description</Label>
              <Textarea
                value={newMilestone.deliverable}
                onChange={(e) =>
                  setNewMilestone((d) => ({ ...d, deliverable: e.target.value }))
                }
                placeholder="What will you deliver?"
                rows={2}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={handleAddSave}
              disabled={!newMilestone.title.trim()}
            >
              <CheckIcon className="size-3.5" data-icon="inline-start" />
              Add milestone
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAdding(false);
                setNewMilestone({ ...EMPTY_MILESTONE });
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {!readOnly && !adding && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAdding(true)}
          className="w-full"
        >
          <PlusIcon className="size-3.5" data-icon="inline-start" />
          Add milestone
        </Button>
      )}

      {milestones.length > 0 && (
        <div className="flex justify-end pt-1">
          <span className="text-sm text-muted-foreground">
            Total:{" "}
            <span className="font-semibold text-foreground">
              €{totalAmount.toLocaleString()}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
