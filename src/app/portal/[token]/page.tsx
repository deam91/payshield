"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { MilestoneStatusBadge } from "@/components/milestones/milestone-status-badge";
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

function RevisionModal({
  milestoneTitle,
  onSubmit,
  onClose,
}: {
  milestoneTitle: string;
  onSubmit: (feedback: string) => void;
  onClose: () => void;
}) {
  const [feedback, setFeedback] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="mb-1 text-base font-semibold text-neutral-900">Request Revision</h3>
        <p className="mb-4 text-sm text-neutral-500">{milestoneTitle}</p>
        <textarea
          className="w-full rounded-lg border border-neutral-200 p-3 text-sm text-neutral-900 outline-none focus:ring-2 focus:ring-indigo-500"
          rows={4}
          placeholder="Describe what needs to be changed…"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-neutral-600 hover:bg-neutral-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!feedback.trim()}
            onClick={() => onSubmit(feedback.trim())}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ClientPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [revisionMilestone, setRevisionMilestone] = useState<Milestone | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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
        setError(json.error ?? "Failed to approve");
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
      setSuccessMsg("Milestone approved.");
      setTimeout(() => setSuccessMsg(null), 3000);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleRevision(milestoneId: string, feedback: string) {
    setRevisionMilestone(null);
    setActionLoading(milestoneId);
    try {
      const res = await fetch(`/api/portal/${token}/milestones/${milestoneId}/revision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback_text: feedback }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to request revision");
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
      setSuccessMsg("Revision requested.");
      setTimeout(() => setSuccessMsg(null), 3000);
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <p className="text-sm text-neutral-500">Loading…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="text-center">
          <p className="text-base font-medium text-neutral-800">Portal unavailable</p>
          <p className="mt-1 text-sm text-neutral-500">{error ?? "This portal link is invalid or has been disabled."}</p>
        </div>
      </div>
    );
  }

  const { project, milestones, freelancer_details } = data;
  const freelancerName = freelancer_details?.business_name ?? freelancer_details?.display_name ?? "Your freelancer";

  return (
    <>
      {revisionMilestone && (
        <RevisionModal
          milestoneTitle={revisionMilestone.title}
          onSubmit={(fb) => handleRevision(revisionMilestone.id, fb)}
          onClose={() => setRevisionMilestone(null)}
        />
      )}

      <div className="min-h-screen bg-neutral-50">
        {/* Header */}
        <header className="border-b border-neutral-200 bg-white px-6 py-4">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            {freelancer_details?.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={freelancer_details.logo_url}
                alt={freelancerName}
                className="h-8 w-8 rounded-full object-cover"
              />
            )}
            <span className="text-sm font-semibold text-neutral-800">{freelancerName}</span>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-6 py-8">
          {successMsg && (
            <div className="mb-6 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 border border-green-200">
              {successMsg}
            </div>
          )}

          {/* Project heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-neutral-900">{project.name}</h1>
            {project.description && (
              <p className="mt-1 text-sm text-neutral-500">{project.description}</p>
            )}
          </div>

          {/* Milestones */}
          {milestones.length === 0 ? (
            <p className="text-sm text-neutral-500">No milestones yet.</p>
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
                    className="rounded-xl border border-neutral-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-sm font-medium text-neutral-900">{milestone.title}</h2>
                        {milestone.deliverable_description && (
                          <p className="mt-0.5 text-xs text-neutral-500">
                            {milestone.deliverable_description}
                          </p>
                        )}
                        {milestone.due_date && (
                          <p className="mt-1 text-xs text-neutral-400">
                            Due {new Date(milestone.due_date).toLocaleDateString()}
                          </p>
                        )}
                        {milestone.revision_limit !== null && milestone.revision_limit !== undefined && (
                          <p className="mt-1 text-xs text-neutral-400">
                            Revisions: {milestone.revision_count ?? 0} / {milestone.revision_limit}
                          </p>
                        )}
                      </div>
                      <MilestoneStatusBadge status={milestone.status} />
                    </div>

                    {/* Deliverable files */}
                    {milestone.deliverable_files && milestone.deliverable_files.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
                          Deliverables
                        </p>
                        {milestone.deliverable_files.map((file: MilestoneDeliverableFile, i: number) => (
                          <a
                            key={i}
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-indigo-600 hover:underline"
                          >
                            <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 002.112 2.13" />
                            </svg>
                            {file.filename}
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Actions */}
                    {canAct && (
                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() => handleApprove(milestone.id)}
                          className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {isActing ? "…" : "Approve"}
                        </button>
                        {!atRevisionLimit && (
                          <button
                            type="button"
                            disabled={isActing}
                            onClick={() => setRevisionMilestone(milestone)}
                            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                          >
                            Request Revision
                          </button>
                        )}
                        {atRevisionLimit && (
                          <span className="text-xs text-neutral-400 self-center">Revision limit reached</span>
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
