"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { queryKeys } from "@/lib/query";
import type { Milestone } from "@/types";

interface MilestoneFormProps {
  projectId: string;
  milestone?: Milestone;
  tierLimitReached?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface FormState {
  title: string;
  description: string;
  deliverable_description: string;
  due_date: string;
  amount: string;
  display_order: string;
}

export function MilestoneForm({
  projectId,
  milestone,
  tierLimitReached,
  onSuccess,
  onCancel,
}: MilestoneFormProps) {
  const queryClient = useQueryClient();
  const isEdit = !!milestone;

  const [form, setForm] = useState<FormState>({
    title: milestone?.title ?? "",
    description: milestone?.description ?? "",
    deliverable_description: milestone?.deliverable_description ?? "",
    due_date: milestone?.due_date ?? "",
    amount: milestone?.amount != null ? String(milestone.amount) : "",
    display_order: milestone?.display_order != null ? String(milestone.display_order) : "0",
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        project_id: projectId,
        title: form.title.trim(),
        description: form.description.trim() || null,
        deliverable_description: form.deliverable_description.trim() || null,
        due_date: form.due_date || null,
        amount: form.amount ? parseFloat(form.amount) : null,
        display_order: parseInt(form.display_order, 10) || 0,
      };

      const url = isEdit ? `/api/milestones/${milestone!.id}` : "/api/milestones";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to save milestone");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.milestones.byProject(projectId) });
      onSuccess?.();
    },
  });

  if (tierLimitReached && !isEdit) {
    return (
      <div className="bg-surface-low rounded-xl border p-6 text-center space-y-3">
        <p className="text-sm font-semibold">Milestone limit reached</p>
        <p className="text-xs text-muted-foreground">
          Free accounts can track up to 5 milestones per project. Upgrade to Pro for unlimited milestones.
        </p>
        <Button size="sm" render={<a href="/upgrade" />}>
          Upgrade to Pro
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
      className="bg-surface-low rounded-xl border p-6 space-y-4"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
        {isEdit ? "Edit Milestone" : "New Milestone"}
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="ms-title">Title</Label>
        <Input
          id="ms-title"
          required
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="e.g. Design mockups"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ms-desc">Description</Label>
        <Textarea
          id="ms-desc"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Scope details…"
          rows={2}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ms-deliverable">Deliverable Description</Label>
        <Textarea
          id="ms-deliverable"
          value={form.deliverable_description}
          onChange={(e) => setForm((f) => ({ ...f, deliverable_description: e.target.value }))}
          placeholder="What will be delivered…"
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="ms-due">Due Date</Label>
          <Input
            id="ms-due"
            type="date"
            value={form.due_date}
            onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ms-amount">Amount (reference)</Label>
          <Input
            id="ms-amount"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            placeholder="0.00"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ms-order">Display Order</Label>
        <Input
          id="ms-order"
          type="number"
          min="0"
          value={form.display_order}
          onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
        />
      </div>

      {mutation.error && (
        <p className="text-xs text-destructive">{(mutation.error as Error).message}</p>
      )}

      <div className="flex gap-2 justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={mutation.isPending}>
          {mutation.isPending ? "Saving…" : isEdit ? "Save Changes" : "Add Milestone"}
        </Button>
      </div>
    </form>
  );
}
