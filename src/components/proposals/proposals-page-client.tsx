"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { ProposalStatusBadge } from "./proposal-status-badge";
import { formatDate } from "@/lib/utils";
import type { Proposal, ProposalStatus, SubscriptionTier } from "@/types";

const STATUS_TABS: { label: string; value: ProposalStatus | "all" }[] = [
  { label: "all", value: "all" },
  { label: "draft", value: "draft" },
  { label: "sent", value: "sent" },
  { label: "accepted", value: "accepted" },
  { label: "declined", value: "declined" },
];

interface ProposalsPageClientProps {
  tier: SubscriptionTier;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const destructiveBtnClass =
  "inline-flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/5 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-destructive transition-all hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50";

export function ProposalsPageClient({ tier }: ProposalsPageClientProps) {
  const [activeTab, setActiveTab] = useState<ProposalStatus | "all">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: proposals = [] } = useQuery<Proposal[]>({
    queryKey: queryKeys.proposals.list(activeTab === "all" ? undefined : activeTab),
    queryFn: async () => {
      const url =
        activeTab === "all"
          ? "/api/proposals"
          : `/api/proposals?status=${activeTab}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: tier === "pro",
  });

  useRealtimeInvalidation(["proposals"]);

  function handleDelete(id: string) {
    if (!confirm("Delete this proposal?")) return;
    setDeletingId(id);
    startTransition(async () => {
      try {
        await fetch(`/api/proposals/${id}`, { method: "DELETE" });
        queryClient.invalidateQueries({ queryKey: queryKeys.proposals.all });
      } finally {
        setDeletingId(null);
      }
    });
  }

  if (tier === "free") {
    return (
      <TerminalCard>
        <WindowChrome
          title="~/payshield/proposals"
          tag="locked"
          tagTone="muted"
        />
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
            $ pro_plan_required
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // upgrade to create proposals · track views · auto-generate contracts
          </p>
          <Link href="/upgrade?from=proposal_locked" className={`${primaryBtnClass} mt-3`}>
            $ upgrade_to_pro
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>
      </TerminalCard>
    );
  }

  const hasActive = proposals.some(
    (p) => p.status === "sent" || p.status === "viewed"
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          //{" "}
          {proposals.length === 0
            ? "no proposals · draft your first pitch"
            : `${proposals.length} ${proposals.length === 1 ? "proposal" : "proposals"} · last_updated_now`}
        </p>
        <Link href="/proposals/new" className={primaryBtnClass}>
          $ new_proposal
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </div>

      {/* Tab filter */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {STATUS_TABS.map((tab) => {
          const selected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={`shrink-0 rounded-md border px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-all ${
                selected
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border/60 bg-background/40 text-muted-foreground hover:border-border hover:text-foreground"
              }`}
            >
              $ {tab.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <TerminalCard>
        <WindowChrome
          title="~/payshield/proposals"
          tag={proposals.length > 0 ? `${proposals.length}` : "empty"}
          tagTone={proposals.length > 0 ? "primary" : "muted"}
          live={hasActive}
        />
        {proposals.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
              $ no_proposals_yet
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // start your first pitch
            </p>
            <Link href="/proposals/new" className={`${primaryBtnClass} mt-3`}>
              $ new_proposal
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-[family-name:var(--font-tech-mono)]">
              <thead>
                <tr className="border-b border-border/60 bg-background/30">
                  {["› title", "› client", "› status", "› created", "› actions"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-[9px] uppercase tracking-widest text-muted-foreground/60"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {proposals.map((proposal) => (
                  <tr
                    key={proposal.id}
                    className="group border-b border-border/30 border-l-2 border-l-transparent transition-colors last:border-b-0 hover:border-l-primary/60 hover:bg-background/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/proposals/${proposal.id}`}
                        className="text-[11px] font-semibold uppercase tracking-wider text-primary/90 hover:text-primary"
                      >
                        {proposal.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-foreground/85">
                      {proposal.client?.name ?? (
                        <span className="text-muted-foreground/50">--</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <ProposalStatusBadge status={proposal.status} />
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-muted-foreground/80">
                      {formatDate(proposal.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={deletingId === proposal.id}
                        onClick={() => handleDelete(proposal.id)}
                        className={destructiveBtnClass}
                      >
                        {deletingId === proposal.id ? "$ deleting..." : "$ del"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TerminalCard>
    </div>
  );
}
