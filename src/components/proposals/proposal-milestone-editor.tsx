"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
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

  return (
    <div className="space-y-4">
      {milestones.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No milestones yet. Add one below.
        </p>
      )}

      {milestones.map((milestone, index) => (
        <div
          key={index}
          className="rounded-lg border bg-surface-low p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Milestone {index + 1}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeMilestone(index)}
              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
            >
              <TrashIcon className="size-4" />
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`milestone-title-${index}`}>Title</Label>
              <Input
                id={`milestone-title-${index}`}
                value={milestone.title}
                onChange={(e) => updateMilestone(index, "title", e.target.value)}
                placeholder="e.g. Design Phase"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`milestone-deliverable-${index}`}>
                Deliverable
              </Label>
              <Input
                id={`milestone-deliverable-${index}`}
                value={milestone.deliverable}
                onChange={(e) =>
                  updateMilestone(index, "deliverable", e.target.value)
                }
                placeholder="e.g. Figma mockups"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`milestone-due-${index}`}>Due Date</Label>
              <Input
                id={`milestone-due-${index}`}
                type="date"
                value={milestone.due_date ?? ""}
                onChange={(e) =>
                  updateMilestone(index, "due_date", e.target.value || null)
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`milestone-amount-${index}`}>Amount ($)</Label>
              <Input
                id={`milestone-amount-${index}`}
                type="number"
                min={0}
                step={0.01}
                value={milestone.amount}
                onChange={(e) =>
                  updateMilestone(index, "amount", parseFloat(e.target.value) || 0)
                }
                placeholder="0.00"
              />
            </div>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={addMilestone}
        className="w-full"
      >
        <PlusIcon className="size-4" data-icon="inline-start" />
        Add Milestone
      </Button>
    </div>
  );
}
