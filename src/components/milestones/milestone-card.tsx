"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MilestoneStatusBadge } from "./milestone-status-badge";
import type { Milestone, MilestoneStatus } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { queryKeys } from "@/lib/query";

interface MilestoneCardProps {
  milestone: Milestone;
  index?: number;
  onAddChangeOrder?: (milestoneId: string) => void;
}

async function patchMilestone(id: string, payload: Record<string, unknown>) {
  const res = await fetch(`/api/milestones/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? "Failed to update milestone");
  return res.json();
}

const STATUS_TRANSITIONS: Partial<Record<MilestoneStatus, { label: string; next: MilestoneStatus }[]>> = {
  not_started: [{ label: "$ start_work", next: "in_progress" }],
  in_progress: [{ label: "$ mark_delivered", next: "delivered" }],
  under_review: [{ label: "$ approve", next: "approved" }],
  revision_requested: [{ label: "$ resubmit", next: "delivered" }],
};

const primaryBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary transition-all hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-50";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-2.5 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

export function MilestoneCard({ milestone, index, onAddChangeOrder }: MilestoneCardProps) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);

  const mutation = useMutation({
    mutationFn: (status: MilestoneStatus) => patchMilestone(milestone.id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.milestones.byProject(milestone.project_id) });
    },
  });

  const transitions = STATUS_TRANSITIONS[milestone.status] ?? [];
  const files = milestone.deliverable_files ?? [];
  const revisionCount = milestone.revision_count ?? 0;
  const revisionLimit = milestone.revision_limit ?? null;
  const revisionRequests = milestone.revision_requests ?? [];
  const latestRevision = revisionRequests[revisionRequests.length - 1];
  const rowIndex = typeof index === "number" ? String(index + 1).padStart(2, "0") : "--";

  return (
    <div className="space-y-3 rounded-md border border-border/60 bg-background/30 p-4 font-[family-name:var(--font-tech-mono)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-muted-foreground/60">
            <span className="text-primary/60">[#{rowIndex}]</span>
            <span>milestone</span>
          </div>
          <h3 className="truncate text-[12px] font-semibold uppercase tracking-wider text-foreground">
            {milestone.title}
          </h3>
          {milestone.description && (
            <p className="line-clamp-2 text-[10px] uppercase tracking-widest text-muted-foreground/80">
              // {milestone.description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <MilestoneStatusBadge status={milestone.status} />
          {milestone.amount != null && (
            <span className="text-[11px] font-semibold text-foreground">
              {formatCurrency(milestone.amount)}
            </span>
          )}
        </div>
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-4 text-[10px] uppercase tracking-widest text-muted-foreground/70">
        {milestone.due_date && <span>// due {formatDate(milestone.due_date)}</span>}
        {revisionLimit != null && (
          <span className={revisionCount >= revisionLimit ? "text-destructive" : ""}>
            // revisions {revisionCount}/{revisionLimit}
          </span>
        )}
        {revisionLimit == null && revisionCount > 0 && (
          <span>// {revisionCount} revision{revisionCount !== 1 ? "s" : ""}</span>
        )}
      </div>

      {/* Client revision requests */}
      {latestRevision && (
        <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
          <div className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-destructive/80">
            <span>›</span>
            <span className="font-semibold">
              {milestone.status === "revision_requested"
                ? "revision_requested"
                : "client_feedback"}
            </span>
            <span className="ml-auto text-muted-foreground/70">
              {formatDate(latestRevision.requested_at)}
            </span>
          </div>
          <p className="whitespace-pre-wrap text-[11px] text-foreground/90">
            {latestRevision.feedback_text}
          </p>
          {revisionRequests.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-[10px] uppercase tracking-widest text-primary hover:underline"
            >
              {expanded
                ? "$ hide_earlier"
                : `$ show_${revisionRequests.length - 1}_earlier`}
            </button>
          )}
          {expanded && revisionRequests.length > 1 && (
            <ul className="space-y-2 border-t border-destructive/20 pt-2">
              {revisionRequests
                .slice(0, -1)
                .reverse()
                .map((rev, i) => (
                  <li key={i} className="space-y-1 text-[10px]">
                    <p className="uppercase tracking-widest text-muted-foreground/70">
                      // {formatDate(rev.requested_at)}
                    </p>
                    <p className="whitespace-pre-wrap text-[11px] text-foreground/90">
                      {rev.feedback_text}
                    </p>
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}

      {/* Deliverable description */}
      {milestone.deliverable_description && (
        <div className="rounded-md border border-border/40 bg-background/40 px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground/80">
          <span className="text-primary/60">$ deliverable →</span>{" "}
          <span className="normal-case tracking-normal text-foreground/90">
            {milestone.deliverable_description}
          </span>
        </div>
      )}

      {/* Files */}
      {files.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // files
          </p>
          <ul className="space-y-1">
            {files.map((file, i) => (
              <li
                key={i}
                className="flex items-center gap-2 text-[10px] uppercase tracking-widest"
              >
                <span className="text-primary/60">›</span>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate text-primary/90 hover:text-primary hover:underline"
                >
                  {file.filename}
                </a>
                <span className="shrink-0 text-muted-foreground/60">v{file.version}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      {(transitions.length > 0 || onAddChangeOrder || milestone.status === "approved") && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {transitions.map((t) => (
            <button
              key={t.next}
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(t.next)}
              className={t.next === "approved" ? primaryBtnClass : ghostBtnClass}
            >
              {t.label}
            </button>
          ))}
          {milestone.status === "approved" && (
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60">
              // approved · no further actions
            </span>
          )}
          {onAddChangeOrder && milestone.status !== "approved" && (
            <button
              type="button"
              onClick={() => onAddChangeOrder(milestone.id)}
              className={`${ghostBtnClass} ml-auto`}
            >
              $ + change_order
            </button>
          )}
        </div>
      )}
    </div>
  );
}
