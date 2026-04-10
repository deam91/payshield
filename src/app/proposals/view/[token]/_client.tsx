"use client";

import {
    SectionLabel,
    TerminalCard,
    WindowChrome,
} from "@/components/shared/terminal";
import type { ProposalMilestone } from "@/types";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface FreelancerDetails {
  display_name: string | null;
  business_name: string | null;
  logo_url: string | null;
}

interface PublicCaseStudy {
  id: string;
  title: string;
  result_metric: string | null;
  client_industry: string | null;
  testimonial_quote: string | null;
}

interface PublicProposal {
  id: string;
  title: string;
  intro: string | null;
  scope: string | null;
  milestones: ProposalMilestone[];
  pricing_breakdown: { label: string; amount: number; notes?: string }[];
  timeline_weeks: number | null;
  expires_at: string | null;
  status: string;
  accepted_at: string | null;
  declined_at: string | null;
  view_token: string;
  client: { id: string; name: string; email: string; company: string | null } | null;
}

interface ViewData {
  proposal: PublicProposal;
  freelancer_details: FreelancerDetails | null;
  case_studies: PublicCaseStudy[];
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function formatDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const mono = "font-[family-name:var(--font-tech-mono)]";
const microMono = `${mono} text-[10px] uppercase tracking-widest text-muted-foreground/70`;

const primaryBtn =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";

const ghostBtn =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

export default function ProposalViewPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ViewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionState, setActionState] = useState<
    "idle" | "accepting" | "declining" | "accepted" | "declined"
  >("idle");
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/proposals/view/${token}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) setError(json.error);
        else setData(json as ViewData);
      })
      .catch(() => setError("Failed to load proposal"))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!data) return;
    if (data.proposal.status === "accepted") setActionState("accepted");
    if (data.proposal.status === "declined") setActionState("declined");
  }, [data]);

  async function handleAccept() {
    setActionError(null);
    setActionState("accepting");
    try {
      const res = await fetch(`/api/proposals/view/${token}/accept`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error ?? "Failed to accept proposal");
        setActionState("idle");
        return;
      }
      setActionState("accepted");
    } catch {
      setActionError("Something went wrong. Please try again.");
      setActionState("idle");
    }
  }

  async function handleDecline() {
    if (!confirm("Are you sure you want to decline this proposal?")) return;
    setActionError(null);
    setActionState("declining");
    try {
      const res = await fetch(`/api/proposals/view/${token}/decline`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error ?? "Failed to decline proposal");
        setActionState("idle");
        return;
      }
      setActionState("declined");
    } catch {
      setActionError("Something went wrong. Please try again.");
      setActionState("idle");
    }
  }

  if (loading) {
    return (
      <PublicShell>
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
            <span className="text-primary/80">$</span> loading proposal
            <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
          </p>
        </div>
      </PublicShell>
    );
  }

  if (error || !data) {
    return (
      <PublicShell>
        <div className="mx-auto max-w-xl py-24">
          <TerminalCard>
            <WindowChrome
              title="~/payshield/proposal/error"
              tag="404"
              tagTone="destructive"
            />
            <div className="space-y-3 p-8 text-center">
              <p className="text-lg font-semibold text-foreground">Proposal unavailable</p>
              <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
                // {error ?? "this proposal link is invalid or has expired"}
              </p>
            </div>
          </TerminalCard>
        </div>
      </PublicShell>
    );
  }

  const { proposal, freelancer_details, case_studies } = data;
  const freelancerName =
    freelancer_details?.business_name ?? freelancer_details?.display_name ?? "Your freelancer";
  const totalAmount = proposal.milestones?.reduce((sum, m) => sum + (m.amount ?? 0), 0) ?? 0;
  const isIdle = actionState === "idle";
  const canAct = isIdle && ["sent", "viewed"].includes(proposal.status);
  const isExpired = proposal.expires_at && new Date(proposal.expires_at) < new Date();
  const proposalRef = `prp_${proposal.id.slice(0, 6)}`;

  return (
    <PublicShell freelancerName={freelancerName} logoUrl={freelancer_details?.logo_url}>
      <div className="mx-auto max-w-3xl space-y-6 px-5 pb-24 pt-10 sm:px-6">
        {/* Title block */}
        <header className="space-y-3">
          <div className={`${microMono} flex items-center gap-3`}>
            <span className="inline-block h-px w-8 bg-primary/60" />
            <span className="text-primary">//01 - proposal.{proposalRef}</span>
          </div>
          <h1 className="text-3xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-4xl">
            {proposal.title}
          </h1>
          {proposal.client?.name && (
            <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
              // prepared for {proposal.client.name.toLowerCase()}
              {proposal.client.company ? ` · ${proposal.client.company.toLowerCase()}` : ""}
            </p>
          )}
        </header>

        {/* Status banners */}
        {actionState === "accepted" && (
          <StatusBanner
            tone="tertiary"
            title="proposal_accepted"
            body={`${freelancerName} has been notified and will be in touch shortly.`}
          />
        )}
        {actionState === "declined" && (
          <StatusBanner
            tone="muted"
            title="proposal_declined"
            body={`${freelancerName} has been notified.`}
          />
        )}
        {isExpired && actionState === "idle" && (
          <StatusBanner
            tone="amber"
            title="proposal_expired"
            body={`expired on ${formatDate(proposal.expires_at!)}`}
          />
        )}
        {actionError && (
          <StatusBanner tone="destructive" title="error" body={actionError} />
        )}

        {/* Intro */}
        {proposal.intro && (
          <TerminalCard>
            <WindowChrome title="~/payshield/proposal/intro" tag="01" />
            <div className="space-y-3 p-6">
              <SectionLabel code="introduction" />
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                {proposal.intro}
              </p>
            </div>
          </TerminalCard>
        )}

        {/* Scope */}
        {proposal.scope && (
          <TerminalCard>
            <WindowChrome title="~/payshield/proposal/scope" tag="02" />
            <div className="space-y-3 p-6">
              <SectionLabel code="scope_of_work" />
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                {proposal.scope}
              </p>
            </div>
          </TerminalCard>
        )}

        {/* Milestones */}
        {proposal.milestones?.length > 0 && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/proposal/milestones"
              tag={`${proposal.milestones.length}`}
              tagTone="primary"
            />
            <div className="space-y-4 p-6">
              <SectionLabel code="milestones" />
              <div className="divide-y divide-border/40">
                {proposal.milestones.map((m, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`${microMono} text-muted-foreground/60`}>
                          [#{String(i + 1).padStart(2, "0")}]
                        </span>
                        <span className="truncate text-sm font-semibold uppercase tracking-wider text-foreground">
                          {m.title}
                        </span>
                      </div>
                      {m.deliverable && (
                        <p className={`${microMono} mt-1`}>// {m.deliverable}</p>
                      )}
                      {m.due_date && (
                        <p className={`${microMono} mt-1`}>
                          // due {formatDate(m.due_date)}
                        </p>
                      )}
                    </div>
                    <p className={`${mono} shrink-0 text-sm font-semibold text-primary`}>
                      {formatCurrency(m.amount ?? 0)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-md border border-primary/30 bg-primary/5 px-4 py-3">
                <span className={`${mono} text-[11px] uppercase tracking-widest text-primary/90`}>
                  $ total →
                </span>
                <span className={`${mono} text-base font-semibold text-primary`}>
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>
          </TerminalCard>
        )}

        {/* Timeline */}
        {(proposal.timeline_weeks || proposal.expires_at) && (
          <TerminalCard>
            <WindowChrome title="~/payshield/proposal/timeline" tag="03" />
            <div className="space-y-3 p-6">
              <SectionLabel code="timeline" />
              <div className="grid gap-4 sm:grid-cols-2">
                {proposal.timeline_weeks && (
                  <div className="space-y-1">
                    <p className={microMono}>// duration</p>
                    <p className={`${mono} text-base font-semibold text-foreground`}>
                      {proposal.timeline_weeks}{" "}
                      {proposal.timeline_weeks === 1 ? "week" : "weeks"}
                    </p>
                  </div>
                )}
                {proposal.expires_at && (
                  <div className="space-y-1">
                    <p className={microMono}>// offer_expires</p>
                    <p className={`${mono} text-base font-semibold text-foreground`}>
                      {formatDate(proposal.expires_at)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </TerminalCard>
        )}

        {/* Case studies */}
        {case_studies.length > 0 && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/proposal/case-studies"
              tag={`${case_studies.length}`}
            />
            <div className="space-y-4 p-6">
              <SectionLabel code="previous_work" />
              <div className="grid gap-3 sm:grid-cols-2">
                {case_studies.map((cs) => (
                  <div
                    key={cs.id}
                    className="space-y-1.5 rounded-md border border-border/60 bg-background/30 p-4"
                  >
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {cs.title}
                    </p>
                    {cs.result_metric && (
                      <p className={`${mono} text-[11px] font-semibold text-tertiary`}>
                        ↳ {cs.result_metric}
                      </p>
                    )}
                    {cs.client_industry && (
                      <p className={microMono}>// {cs.client_industry.toLowerCase()}</p>
                    )}
                    {cs.testimonial_quote && (
                      <blockquote className={`${microMono} mt-2 border-l-2 border-primary/40 pl-2 italic`}>
                        &ldquo;{cs.testimonial_quote}&rdquo;
                      </blockquote>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </TerminalCard>
        )}

        {/* Accept / Decline */}
        {canAct && !isExpired && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/proposal/decision"
              tag="action_required"
              tagTone="primary"
            />
            <div className="space-y-4 p-6">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                  Ready to proceed?
                </h2>
                <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
                  // accepting confirms the engagement with {freelancerName.toLowerCase()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-dashed border-border/50 pt-4">
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={!isIdle}
                  className={primaryBtn}
                >
                  $ accept_proposal
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDecline}
                  disabled={!isIdle}
                  className={ghostBtn}
                >
                  $ decline
                </button>
              </div>
            </div>
          </TerminalCard>
        )}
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

      {/* Header */}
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

function StatusBanner({
  tone,
  title,
  body,
}: {
  tone: "tertiary" | "muted" | "amber" | "destructive";
  title: string;
  body: string;
}) {
  const tones: Record<typeof tone, string> = {
    tertiary: "border-tertiary/40 bg-tertiary/10 text-tertiary",
    muted: "border-border/60 bg-background/40 text-muted-foreground",
    amber: "border-amber-400/40 bg-amber-400/10 text-amber-400",
    destructive: "border-destructive/40 bg-destructive/10 text-destructive",
  };
  return (
    <div
      className={`flex items-start gap-2.5 rounded-md border px-4 py-3 ${tones[tone]}`}
    >
      <span aria-hidden className="mt-0.5 font-[family-name:var(--font-tech-mono)]">
        ›
      </span>
      <div className="space-y-0.5">
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest">
          {title}
        </p>
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest opacity-80">
          // {body}
        </p>
      </div>
    </div>
  );
}
