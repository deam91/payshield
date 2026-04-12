"use client";

import { MilestoneStatusBadge } from "@/components/milestones/milestone-status-badge";
import {
  SectionLabel,
  TerminalCard,
  terminalTextareaClass,
  TerminalTextareaWrap,
  WindowChrome,
} from "@/components/shared/terminal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Milestone, MilestoneDeliverableFile } from "@/types";
import { PaperClipIcon } from "@heroicons/react/24/outline";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface FreelancerDetails {
  display_name: string | null;
  business_name: string | null;
  logo_url: string | null;
}

interface PortalTask {
  id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  status_changed_at: string | null;
  created_at: string;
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
  tasks: PortalTask[];
  freelancer_details: FreelancerDetails | null;
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

const mono = "font-[family-name:var(--font-tech-mono)]";
const microMono = `${mono} text-[10px] uppercase tracking-widest text-muted-foreground/70`;

const primaryBtn =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";

const ghostBtn =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

const tertiaryBtn =
  "inline-flex items-center gap-1.5 rounded-md border border-tertiary/40 bg-tertiary/10 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-semibold uppercase tracking-widest text-tertiary transition-all hover:border-tertiary/60 hover:bg-tertiary/15 disabled:cursor-not-allowed disabled:opacity-60";

export default function ClientPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [revisionMilestone, setRevisionMilestone] = useState<Milestone | null>(null);
  const [revisionFeedback, setRevisionFeedback] = useState("");
  const [expandedRevisions, setExpandedRevisions] = useState<Set<string>>(new Set());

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
                      revision_requests: [
                        ...(m.revision_requests ?? []),
                        { feedback_text: feedback, requested_at: new Date().toISOString() },
                      ],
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
      <PublicShell>
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
            <span className="text-primary/80">$</span> loading portal
            <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
          </p>
        </div>
      </PublicShell>
    );
  }

  if (error || !data) {
    return (
      <PublicShell>
        <div className="mx-auto max-w-xl px-5 py-24">
          <TerminalCard>
            <WindowChrome
              title="~/payshield/portal/error"
              tag="404"
              tagTone="destructive"
            />
            <div className="space-y-3 p-8 text-center">
              <p className="text-lg font-semibold text-foreground">Portal unavailable</p>
              <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
                // {error ?? "this portal link is invalid or has been disabled"}
              </p>
            </div>
          </TerminalCard>
        </div>
      </PublicShell>
    );
  }

  const { project, milestones, tasks, freelancer_details } = data;
  const freelancerName =
    freelancer_details?.business_name ?? freelancer_details?.display_name ?? "Your freelancer";
  const projectRef = `prj_${project.id.slice(0, 6)}`;

  const approved = milestones.filter((m) => m.status === "approved").length;
  const total = milestones.length;

  return (
    <PublicShell freelancerName={freelancerName} logoUrl={freelancer_details?.logo_url}>
      <Dialog
        open={revisionMilestone !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevisionMilestone(null);
            setRevisionFeedback("");
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="flex w-[96vw] max-w-lg flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl ring-0"
        >
          <WindowChrome
            title="~/payshield/portal/revision.draft"
            tag="draft"
            tagTone="primary"
          />
          <div className="space-y-4 p-5">
            <DialogHeader className="space-y-1 text-left">
              <DialogTitle className="text-base font-semibold text-foreground">
                Request Revision
              </DialogTitle>
              <DialogDescription
                className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}
              >
                // {revisionMilestone?.title}
              </DialogDescription>
            </DialogHeader>
            <TerminalTextareaWrap>
              <Textarea
                rows={5}
                placeholder="describe what needs to be changed..."
                value={revisionFeedback}
                onChange={(e) => setRevisionFeedback(e.target.value)}
                className={terminalTextareaClass}
              />
            </TerminalTextareaWrap>
            <div className="flex justify-end gap-2 border-t border-dashed border-border/50 pt-4">
              <button
                type="button"
                onClick={() => {
                  setRevisionMilestone(null);
                  setRevisionFeedback("");
                }}
                className={ghostBtn}
              >
                $ cancel
              </button>
              <button
                type="button"
                disabled={!revisionFeedback.trim()}
                onClick={handleRevisionSubmit}
                className={primaryBtn}
              >
                $ submit
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="mx-auto max-w-6xl space-y-6 px-5 pb-24 pt-10 sm:px-6">
        {/* Project heading */}
        <header className="space-y-3">
          <div className={`${microMono} flex items-center gap-3`}>
            <span className="inline-block h-px w-8 bg-primary/60" />
            <span className="text-primary">//01 - project.{projectRef}</span>
          </div>
          <h1 className="text-3xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-4xl">
            {project.name}
          </h1>
          {project.description && (
            <p className="text-base leading-relaxed text-muted-foreground">
              {project.description}
            </p>
          )}
        </header>

        {/* Bento: Progress + Milestones (left) / Activity (right) */}
        <div className="grid items-start gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {/* Progress strip */}
            {total > 0 && (
              <TerminalCard>
                <WindowChrome
                  title="~/payshield/portal/progress"
                  tag={`${approved}/${total}`}
                  tagTone="primary"
                />
                <div className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className={`${microMono}`}>// approved milestones</span>
                    <span className={`${mono} text-sm font-semibold text-foreground`}>
                      {approved}/{total}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-border/60">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${total === 0 ? 0 : (approved / total) * 100}%` }}
                    />
                  </div>
                </div>
              </TerminalCard>
            )}

            {/* Milestones */}
            {milestones.length === 0 ? (
          <TerminalCard>
            <WindowChrome title="~/payshield/portal/milestones" />
            <p className={`${mono} px-5 py-10 text-center text-[11px] uppercase tracking-widest text-muted-foreground`}>
              // no milestones yet
            </p>
          </TerminalCard>
        ) : (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/portal/milestones"
              tag={`${milestones.length}`}
            />
            <div className="space-y-4 p-5">
              <SectionLabel code="milestones" />
              <div className="space-y-3">
                {milestones.map((milestone, i) => {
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
                      className="rounded-md border border-border/60 bg-background/30 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`${microMono} text-muted-foreground/60`}>
                              [#{String(i + 1).padStart(2, "0")}]
                            </span>
                            <span className="truncate text-sm font-semibold uppercase tracking-wider text-foreground">
                              {milestone.title}
                            </span>
                          </div>
                          {milestone.deliverable_description && (
                            <p className={`${microMono}`}>
                              // {milestone.deliverable_description}
                            </p>
                          )}
                          {milestone.due_date && (
                            <p className={`${microMono}`}>
                              // due {new Date(milestone.due_date).toLocaleDateString()}
                            </p>
                          )}
                          {milestone.revision_limit !== null &&
                            milestone.revision_limit !== undefined && (
                              <p className={`${microMono}`}>
                                // revisions {milestone.revision_count ?? 0}/
                                {milestone.revision_limit}
                              </p>
                            )}
                        </div>
                        <div className="shrink-0">
                          <MilestoneStatusBadge status={milestone.status} />
                        </div>
                      </div>

                      {/* Revision feedback */}
                      {milestone.revision_requests &&
                        milestone.revision_requests.length > 0 && (() => {
                          const revs = milestone.revision_requests;
                          const latest = revs[revs.length - 1];
                          const isExpanded = expandedRevisions.has(milestone.id);
                          return (
                            <div className="mt-3 space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
                              <div className="flex items-center gap-2">
                                <span className={`${mono} text-[9px] uppercase tracking-widest font-semibold text-destructive/80`}>
                                  › {milestone.status === "revision_requested"
                                    ? "revision_requested"
                                    : "your_feedback"}
                                </span>
                                <span className={`${microMono} ml-auto`}>
                                  {new Date(latest.requested_at).toLocaleDateString()}
                                </span>
                              </div>
                              <p className={`${mono} whitespace-pre-wrap text-[11px] text-foreground/90`}>
                                {latest.feedback_text}
                              </p>
                              {revs.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedRevisions((prev) => {
                                      const next = new Set(prev);
                                      if (next.has(milestone.id)) next.delete(milestone.id);
                                      else next.add(milestone.id);
                                      return next;
                                    })
                                  }
                                  className={`${mono} text-[10px] uppercase tracking-widest text-primary hover:underline`}
                                >
                                  {isExpanded
                                    ? "$ hide_earlier"
                                    : `$ show_${revs.length - 1}_earlier`}
                                </button>
                              )}
                              {isExpanded && revs.length > 1 && (
                                <ul className="space-y-2 border-t border-destructive/20 pt-2">
                                  {revs
                                    .slice(0, -1)
                                    .reverse()
                                    .map((rev, i) => (
                                      <li key={i} className="space-y-1">
                                        <p className={`${microMono}`}>
                                          // {new Date(rev.requested_at).toLocaleDateString()}
                                        </p>
                                        <p className={`${mono} whitespace-pre-wrap text-[11px] text-foreground/90`}>
                                          {rev.feedback_text}
                                        </p>
                                      </li>
                                    ))}
                                </ul>
                              )}
                            </div>
                          );
                        })()}

                      {/* Deliverable files */}
                      {milestone.deliverable_files &&
                        milestone.deliverable_files.length > 0 && (
                          <div className="mt-3 space-y-1.5 border-t border-dashed border-border/50 pt-3">
                            <p className={`${microMono}`}>// deliverables</p>
                            <div className="flex flex-col gap-1">
                              {milestone.deliverable_files.map(
                                (file: MilestoneDeliverableFile, idx: number) => (
                                  <a
                                    key={idx}
                                    href={file.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`${mono} inline-flex items-center gap-1.5 text-[11px] text-primary transition-colors hover:text-primary/80`}
                                  >
                                    <PaperClipIcon className="size-3.5 shrink-0" />
                                    <span className="truncate">{file.filename}</span>
                                    <span aria-hidden className="opacity-60">
                                      →
                                    </span>
                                  </a>
                                )
                              )}
                            </div>
                          </div>
                        )}

                      {/* Actions */}
                      {canAct && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-border/50 pt-3">
                          <button
                            type="button"
                            disabled={isActing}
                            onClick={() => handleApprove(milestone.id)}
                            className={tertiaryBtn}
                          >
                            $ {isActing ? "..." : "approve"}
                          </button>
                          {!atRevisionLimit && (
                            <button
                              type="button"
                              disabled={isActing}
                              onClick={() => setRevisionMilestone(milestone)}
                              className={ghostBtn}
                            >
                              $ request_revision
                            </button>
                          )}
                          {atRevisionLimit && (
                            <span className={`${microMono} self-center`}>
                              // revision limit reached
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </TerminalCard>
        )}
          </div>{/* close left column */}

          {/* Recent Activity — Tasks */}
          {tasks.length > 0 && (
            <div className="overflow-hidden rounded-xl lg:col-span-2 border border-border/60 bg-surface-low/80 backdrop-blur-xl lg:sticky lg:top-20">
              {/* Window chrome */}
              <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
                <div className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-destructive/60" />
                  <span className="size-2.5 rounded-full bg-primary/40" />
                  <span className="size-2.5 rounded-full bg-tertiary/60" />
                </div>
                <div className={`ml-3 ${mono} text-[10px] text-muted-foreground`}>
                  $ tail -f activity.log
                </div>
              </div>

              <div className="relative p-5">
                <ul className="space-y-3">
                  {tasks.map((task) => {
                    const tagStyle =
                      task.status === "done"
                        ? "text-tertiary"
                        : task.status === "in_progress"
                          ? "text-primary"
                          : "text-muted-foreground";

                    const timeStr = task.status_changed_at ?? task.created_at;
                    const relTime = getRelativeTime(timeStr);

                    return (
                      <li
                        key={task.id}
                        className={`flex items-start gap-3 ${mono} text-[11px] leading-relaxed`}
                      >
                        <span className={`shrink-0 uppercase tracking-widest ${tagStyle}`}>
                          [{task.status === "in_progress" ? "wip" : task.status}]
                        </span>
                        <span className="flex-1 text-foreground/90">
                          {task.title}
                          {task.description && (
                            <span className="text-muted-foreground/60"> — {task.description}</span>
                          )}
                        </span>
                        <span className="shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground/60">
                          {relTime}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>{/* close grid */}
      </div>
    </PublicShell>
  );
}

// ─── Shared shell ──────────────────────────────────────────────────────

function PublicShell({
  children,
  freelancerName,
  logoUrl,
}: {
  children: React.ReactNode;
  freelancerName?: string;
  logoUrl?: string | null;
}) {
  return (
    <div className="dark relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased">
      <style>{`
        .tech-grid {
          background-image:
            linear-gradient(to right, rgba(184, 195, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(184, 195, 255, 0.055) 1px, transparent 1px);
          background-size: 56px 56px;
        }
        .tech-grid-mask {
          -webkit-mask-image: radial-gradient(ellipse 90% 60% at 50% 0%, black 35%, transparent 80%);
                  mask-image: radial-gradient(ellipse 90% 60% at 50% 0%, black 35%, transparent 80%);
        }
        .glow-primary {
          box-shadow: 0 0 80px -10px rgba(184, 195, 255, 0.25);
        }
        .mesh {
          background:
            radial-gradient(ellipse 60% 40% at 20% 0%, rgba(184, 195, 255, 0.16), transparent 60%),
            radial-gradient(ellipse 70% 50% at 85% 10%, rgba(109, 113, 232, 0.18), transparent 65%);
        }
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .caret { animation: blink 1.1s step-end infinite; }
      `}</style>

      <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
      <div className="tech-grid tech-grid-mask pointer-events-none absolute inset-0" aria-hidden />

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5 sm:px-6">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={freelancerName ?? "freelancer"}
                className="h-7 w-7 rounded-md border border-border/60 object-cover"
              />
            ) : (
              <div className="flex size-7 items-center justify-center rounded-md border border-border/60 bg-background/60 font-[family-name:var(--font-tech-mono)] text-[10px] font-bold text-muted-foreground">
                {(freelancerName ?? "?").charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-sm font-semibold tracking-tight text-foreground">
              {freelancerName ?? "PayShield"}
            </span>
          </div>
          <div className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            powered by <span className="text-primary">payshield</span>
          </div>
        </div>
      </header>

      <main className="relative">{children}</main>
    </div>
  );
}
