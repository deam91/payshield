"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { ProposalMilestone } from "@/types";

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
  return new Date(s).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export default function ProposalViewPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ViewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionState, setActionState] = useState<"idle" | "accepting" | "declining" | "accepted" | "declined">("idle");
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

  // Reflect already-terminal status from DB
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
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <p className="text-sm text-neutral-500">Loading…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="text-center">
          <p className="text-base font-medium text-neutral-800">Proposal unavailable</p>
          <p className="mt-1 text-sm text-neutral-500">
            {error ?? "This proposal link is invalid or has expired."}
          </p>
        </div>
      </div>
    );
  }

  const { proposal, freelancer_details, case_studies } = data;
  const freelancerName =
    freelancer_details?.business_name ?? freelancer_details?.display_name ?? "Your freelancer";
  const totalAmount = proposal.milestones?.reduce((sum, m) => sum + (m.amount ?? 0), 0) ?? 0;
  const isIdle = actionState === "idle";
  const canAct = isIdle && ["sent", "viewed"].includes(proposal.status);
  const isExpired = proposal.expires_at && new Date(proposal.expires_at) < new Date();

  return (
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

      <main className="mx-auto max-w-3xl px-6 py-8 space-y-6">
        {/* Status banners */}
        {actionState === "accepted" && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
            Proposal accepted — {freelancerName} has been notified and will be in touch shortly.
          </div>
        )}
        {actionState === "declined" && (
          <div className="rounded-lg bg-neutral-100 border border-neutral-200 px-4 py-3 text-sm text-neutral-600">
            You have declined this proposal. {freelancerName} has been notified.
          </div>
        )}
        {isExpired && actionState === "idle" && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
            This proposal expired on {formatDate(proposal.expires_at!)}.
          </div>
        )}
        {actionError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            {actionError}
          </div>
        )}

        {/* Title */}
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">{proposal.title}</h1>
          {proposal.client?.name && (
            <p className="mt-1 text-sm text-neutral-500">Prepared for {proposal.client.name}</p>
          )}
        </div>

        {/* Intro */}
        {proposal.intro && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-3">
              Introduction
            </h2>
            <p className="text-sm text-neutral-700 whitespace-pre-wrap">{proposal.intro}</p>
          </div>
        )}

        {/* Scope */}
        {proposal.scope && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-3">
              Scope of Work
            </h2>
            <p className="text-sm text-neutral-700 whitespace-pre-wrap">{proposal.scope}</p>
          </div>
        )}

        {/* Milestones */}
        {proposal.milestones?.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-4">
              Milestones
            </h2>
            <div className="space-y-3">
              {proposal.milestones.map((m, i) => (
                <div key={i} className="flex items-start justify-between gap-4 py-2 border-b border-neutral-100 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900">{m.title}</p>
                    {m.deliverable && (
                      <p className="text-xs text-neutral-500 mt-0.5">{m.deliverable}</p>
                    )}
                    {m.due_date && (
                      <p className="text-xs text-neutral-400 mt-0.5">Due {formatDate(m.due_date)}</p>
                    )}
                  </div>
                  <p className="text-sm font-medium text-neutral-900 shrink-0">
                    {formatCurrency(m.amount ?? 0)}
                  </p>
                </div>
              ))}
              <div className="flex justify-between pt-2">
                <p className="text-sm font-semibold text-neutral-900">Total</p>
                <p className="text-sm font-semibold text-neutral-900">{formatCurrency(totalAmount)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Timeline */}
        {(proposal.timeline_weeks || proposal.expires_at) && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-3">
              Timeline
            </h2>
            <div className="flex gap-8 text-sm">
              {proposal.timeline_weeks && (
                <div>
                  <p className="text-xs text-neutral-400 mb-0.5">Duration</p>
                  <p className="font-medium text-neutral-900">
                    {proposal.timeline_weeks} {proposal.timeline_weeks === 1 ? "week" : "weeks"}
                  </p>
                </div>
              )}
              {proposal.expires_at && (
                <div>
                  <p className="text-xs text-neutral-400 mb-0.5">Offer expires</p>
                  <p className="font-medium text-neutral-900">{formatDate(proposal.expires_at)}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Case studies */}
        {case_studies.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-4">
              Previous Work
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {case_studies.map((cs) => (
                <div key={cs.id} className="rounded-lg border border-neutral-100 bg-neutral-50 p-4 space-y-1">
                  <p className="text-sm font-medium text-neutral-900">{cs.title}</p>
                  {cs.result_metric && (
                    <p className="text-xs font-medium text-green-700">{cs.result_metric}</p>
                  )}
                  {cs.client_industry && (
                    <p className="text-xs text-neutral-500 capitalize">{cs.client_industry}</p>
                  )}
                  {cs.testimonial_quote && (
                    <p className="text-xs text-neutral-500 italic mt-1">"{cs.testimonial_quote}"</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Accept / Decline */}
        {canAct && !isExpired && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-neutral-900 mb-1">Ready to proceed?</h2>
            <p className="text-sm text-neutral-500 mb-4">
              Accepting this proposal will confirm the engagement with {freelancerName}.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleAccept}
                disabled={!isIdle}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Accept Proposal
              </button>
              <button
                type="button"
                onClick={handleDecline}
                disabled={!isIdle}
                className="rounded-lg border border-neutral-200 px-5 py-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
