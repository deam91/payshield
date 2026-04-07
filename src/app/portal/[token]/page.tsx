"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PaperClipIcon } from "@heroicons/react/24/outline";
import { MilestoneStatusBadge } from "@/components/milestones/milestone-status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Milestone, MilestoneDeliverableFile } from "@/types";

interface FreelancerDetails {
  display_name: string | null;
  business_name: string | null;
  logo_url: string | null;
}

interface PortalProject {
  id: string;
  name: string;
  description: string | null;
  portal_enabled: boolean;
}

interface PortalData {
  project: PortalProject;
  milestones: Milestone[];
  freelancer_details: FreelancerDetails | null;
}

export default function ClientPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [revisionMilestone, setRevisionMilestone] = useState<Milestone | null>(null);
  const [revisionFeedback, setRevisionFeedback] = useState("");

  useEffect(() => {
    fetch(`/api/portal/${token}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) setError(json.error);
        else setData(json as PortalData);
      })
      .catch(() => setError("Failed to load portal"))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleApprove(milestoneId: string) {
    setActionLoading(milestoneId);
    try {
      const res = await fetch(`/api/portal/${token}/milestones/${milestoneId}/approve`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to approve");
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              milestones: prev.milestones.map((m) =>
                m.id === milestoneId ? { ...m, status: "approved" as const } : m
              ),
            }
          : prev
      );
      toast.success("Milestone approved");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleRevisionSubmit() {
    if (!revisionMilestone) return;
    const milestoneId = revisionMilestone.id;
    const feedback = revisionFeedback.trim();
    if (!feedback) return;
    setRevisionMilestone(null);
    setRevisionFeedback("");
    setActionLoading(milestoneId);
    try {
      const res = await fetch(`/api/portal/${token}/milestones/${milestoneId}/revision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback_text: feedback }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to request revision");
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              milestones: prev.milestones.map((m) =>
                m.id === milestoneId
                  ? {
                      ...m,
                      status: "revision_requested" as const,
                      revision_count: (m.revision_count ?? 0) + 1,
                    }
                  : m
              ),
            }
          : prev
      );
      toast.success("Revision requested");
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-base font-medium text-foreground">Portal unavailable</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {error ?? "This portal link is invalid or has been disabled."}
          </p>
        </div>
      </div>
    );
  }

  const { project, milestones, freelancer_details } = data;
  const freelancerName =
    freelancer_details?.business_name ?? freelancer_details?.display_name ?? "Your freelancer";

  return (
    <>
      <Dialog
        open={revisionMilestone !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevisionMilestone(null);
            setRevisionFeedback("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Revision</DialogTitle>
            <DialogDescription>{revisionMilestone?.title}</DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            placeholder="Describe what needs to be changed…"
            value={revisionFeedback}
            onChange={(e) => setRevisionFeedback(e.target.value)}
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRevisionMilestone(null);
                setRevisionFeedback("");
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={!revisionFeedback.trim()}
              onClick={handleRevisionSubmit}
            >
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border bg-surface-low px-6 py-4">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            {freelancer_details?.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={freelancer_details.logo_url}
                alt={freelancerName}
                className="h-8 w-8 rounded-full object-cover"
              />
            )}
            <span className="text-sm font-semibold text-foreground">{freelancerName}</span>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-6 py-8">
          {/* Project heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-foreground">{project.name}</h1>
            {project.description && (
              <p className="mt-1 text-sm text-muted-foreground">{project.description}</p>
            )}
          </div>

          {/* Milestones */}
          {milestones.length === 0 ? (
            <p className="text-sm text-muted-foreground">No milestones yet.</p>
          ) : (
            <div className="space-y-4">
              {milestones.map((milestone) => {
                const canAct =
                  milestone.status === "delivered" || milestone.status === "under_review";
                const atRevisionLimit =
                  milestone.revision_limit !== null &&
                  milestone.revision_limit !== undefined &&
                  (milestone.revision_count ?? 0) >= milestone.revision_limit;
                const isActing = actionLoading === milestone.id;

                return (
                  <div
                    key={milestone.id}
                    className="rounded-xl border border-border bg-surface-low p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-sm font-medium text-foreground">{milestone.title}</h2>
                        {milestone.deliverable_description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {milestone.deliverable_description}
                          </p>
                        )}
                        {milestone.due_date && (
                          <p className="mt-1 text-xs text-muted-foreground/70">
                            Due {new Date(milestone.due_date).toLocaleDateString()}
                          </p>
                        )}
                        {milestone.revision_limit !== null &&
                          milestone.revision_limit !== undefined && (
                            <p className="mt-1 text-xs text-muted-foreground/70">
                              Revisions: {milestone.revision_count ?? 0} / {milestone.revision_limit}
                            </p>
                          )}
                      </div>
                      <MilestoneStatusBadge status={milestone.status} />
                    </div>

                    {/* Deliverable files */}
                    {milestone.deliverable_files && milestone.deliverable_files.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Deliverables
                        </p>
                        {milestone.deliverable_files.map(
                          (file: MilestoneDeliverableFile, i: number) => (
                            <a
                              key={i}
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                            >
                              <PaperClipIcon className="size-3.5 shrink-0" />
                              {file.filename}
                            </a>
                          )
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    {canAct && (
                      <div className="mt-4 flex items-center gap-2">
                        <Button
                          size="sm"
                          disabled={isActing}
                          onClick={() => handleApprove(milestone.id)}
                          className="bg-tertiary/20 text-tertiary hover:bg-tertiary/30 border-0"
                        >
                          {isActing ? "…" : "Approve"}
                        </Button>
                        {!atRevisionLimit && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isActing}
                            onClick={() => setRevisionMilestone(milestone)}
                          >
                            Request Revision
                          </Button>
                        )}
                        {atRevisionLimit && (
                          <span className="text-xs text-muted-foreground/70 self-center">
                            Revision limit reached
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
