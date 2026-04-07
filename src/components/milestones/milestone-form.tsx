"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  NumberedFieldLabel,
  TerminalFieldWrap,
  TerminalTextareaWrap,
  terminalInputClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";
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

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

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
      <div className="flex flex-col items-center gap-3 py-10 text-center font-[family-name:var(--font-tech-mono)]">
        <p className="text-[11px] uppercase tracking-widest text-foreground">
          $ milestone_limit_reached
        </p>
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // free accounts track up to 5 milestones · upgrade for unlimited
        </p>
        <Link href="/upgrade" className={`${primaryBtnClass} mt-2`}>
          $ upgrade_to_pro →
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
      className="space-y-4 font-[family-name:var(--font-tech-mono)]"
    >
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
        // {isEdit ? "edit_milestone" : "new_milestone"}
      </p>

      <div className="space-y-1.5">
        <NumberedFieldLabel index="01" name="title" htmlFor="ms-title" />
        <TerminalFieldWrap>
          <Input
            id="ms-title"
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. design_mockups"
            className={terminalInputClass}
          />
        </TerminalFieldWrap>
      </div>

      <div className="space-y-1.5">
        <NumberedFieldLabel index="02" name="description" htmlFor="ms-desc" />
        <TerminalTextareaWrap>
          <Textarea
            id="ms-desc"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="scope details..."
            rows={2}
            className={terminalTextareaClass}
          />
        </TerminalTextareaWrap>
      </div>

      <div className="space-y-1.5">
        <NumberedFieldLabel index="03" name="deliverable" htmlFor="ms-deliverable" />
        <TerminalTextareaWrap>
          <Textarea
            id="ms-deliverable"
            value={form.deliverable_description}
            onChange={(e) =>
              setForm((f) => ({ ...f, deliverable_description: e.target.value }))
            }
            placeholder="what will be delivered..."
            rows={2}
            className={terminalTextareaClass}
          />
        </TerminalTextareaWrap>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <NumberedFieldLabel index="04" name="due_date" htmlFor="ms-due" />
          <TerminalFieldWrap>
            <Input
              id="ms-due"
              type="date"
              value={form.due_date}
              onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
        <div className="space-y-1.5">
          <NumberedFieldLabel index="05" name="amount" htmlFor="ms-amount" />
          <TerminalFieldWrap>
            <Input
              id="ms-amount"
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0.00"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
      </div>

      <div className="space-y-1.5">
        <NumberedFieldLabel index="06" name="display_order" htmlFor="ms-order" />
        <TerminalFieldWrap>
          <Input
            id="ms-order"
            type="number"
            min="0"
            value={form.display_order}
            onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
            className={terminalInputClass}
          />
        </TerminalFieldWrap>
      </div>

      {mutation.error && (
        <p className="text-[10px] uppercase tracking-widest text-destructive">
          // {(mutation.error as Error).message}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        {onCancel && (
          <button type="button" onClick={onCancel} className={ghostBtnClass}>
            $ cancel
          </button>
        )}
        <button type="submit" disabled={mutation.isPending} className={primaryBtnClass}>
          {mutation.isPending
            ? "$ saving..."
            : isEdit
              ? "$ save_changes →"
              : "$ add_milestone →"}
        </button>
      </div>
    </form>
  );
}
