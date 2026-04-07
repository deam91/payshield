"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { MilestoneStatusBadge } from "./milestone-status-badge";
import type { Milestone, MilestoneStatus } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { queryKeys } from "@/lib/query";
import {
  DocumentArrowDownIcon,
  PaperClipIcon,
  ChatBubbleLeftEllipsisIcon,
} from "@heroicons/react/24/outline";

interface MilestoneCardProps {
  milestone: Milestone;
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
  not_started: [{ label: "Start Work", next: "in_progress" }],
  in_progress: [{ label: "Mark as Delivered", next: "delivered" }],
  under_review: [
    { label: "Approve", next: "approved" },
  ],
  revision_requested: [{ label: "Resubmit", next: "delivered" }],
};

export function MilestoneCard({ milestone, onAddChangeOrder }: MilestoneCardProps) {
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

  return (
    <div className="bg-surface-low rounded-xl border p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-sm truncate">{milestone.title}</h3>
            <MilestoneStatusBadge status={milestone.status} />
          </div>
          {milestone.description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{milestone.description}</p>
          )}
        </div>
        {milestone.amount != null && (
          <span className="text-sm font-semibold text-foreground shrink-0">
            {formatCurrency(milestone.amount)}
          </span>
        )}
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
        {milestone.due_date && (
          <span>Due {formatDate(milestone.due_date)}</span>
        )}
        {revisionLimit != null && (
          <span className={revisionCount >= revisionLimit ? "text-destructive font-medium" : ""}>
            Revisions: {revisionCount}/{revisionLimit}
          </span>
        )}
        {revisionLimit == null && revisionCount > 0 && (
          <span>{revisionCount} revision{revisionCount !== 1 ? "s" : ""}</span>
        )}
      </div>

      {/* Client revision requests */}
      {latestRevision && (
        <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <ChatBubbleLeftEllipsisIcon className="size-4 text-warning shrink-0" />
            <p className="text-xs font-semibold text-foreground">
              {milestone.status === "revision_requested"
                ? "Revision requested by client"
                : "Latest client feedback"}
            </p>
            <span className="text-xs text-muted-foreground ml-auto">
              {formatDate(latestRevision.requested_at)}
            </span>
          </div>
          <p className="text-xs text-foreground whitespace-pre-wrap">
            {latestRevision.feedback_text}
          </p>
          {revisionRequests.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-xs text-primary hover:underline"
            >
              {expanded
                ? "Hide earlier revisions"
                : `Show ${revisionRequests.length - 1} earlier revision${revisionRequests.length - 1 !== 1 ? "s" : ""}`}
            </button>
          )}
          {expanded && revisionRequests.length > 1 && (
            <ul className="space-y-2 border-t border-warning/20 pt-2">
              {revisionRequests
                .slice(0, -1)
                .reverse()
                .map((rev, i) => (
                  <li key={i} className="text-xs space-y-1">
                    <p className="text-muted-foreground">
                      {formatDate(rev.requested_at)}
                    </p>
                    <p className="text-foreground whitespace-pre-wrap">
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
        <div className="text-xs text-muted-foreground bg-surface-high rounded-lg px-3 py-2">
          <span className="font-semibold text-foreground">Deliverable: </span>
          {milestone.deliverable_description}
        </div>
      )}

      {/* Files */}
      {files.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Files</p>
          <ul className="space-y-1">
            {files.map((file, i) => (
              <li key={i} className="flex items-center gap-2 text-xs">
                <PaperClipIcon className="size-3 text-muted-foreground shrink-0" />
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline truncate"
                >
                  {file.filename}
                </a>
                <span className="text-muted-foreground shrink-0">v{file.version}</span>
                <DocumentArrowDownIcon className="size-3 text-muted-foreground shrink-0" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      {(transitions.length > 0 || onAddChangeOrder) && (
        <div className="flex items-center gap-2 flex-wrap pt-1">
          {transitions.map((t) => (
            <Button
              key={t.next}
              size="sm"
              variant={t.next === "approved" ? "default" : "outline"}
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(t.next)}
            >
              {t.label}
            </Button>
          ))}
          {milestone.status === "approved" && (
            <span className="text-xs text-muted-foreground italic">Approved — no further actions</span>
          )}
          {onAddChangeOrder && milestone.status !== "approved" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onAddChangeOrder(milestone.id)}
              className="ml-auto text-muted-foreground"
            >
              + Change Order
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
