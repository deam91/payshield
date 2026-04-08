"use client";

import { ContractWizardDialog } from "@/components/contracts/contract-wizard-dialog";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { queryKeys } from "@/lib/query";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CaseStudy, Proposal } from "@/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ProposalStatusBadge } from "./proposal-status-badge";

interface ProposalDetailClientProps {
  id: string;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";
const destructiveBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-destructive transition-all hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50";

function StatRow({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "primary" | "muted";
}) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/30 py-2 last:border-b-0">
      <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
        <span className="text-primary/60">$</span> {label}{" "}
        <span className="opacity-30">→</span>
      </span>
      <span
        className={`font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest ${
          tone === "primary"
            ? "text-primary"
            : tone === "muted"
            ? "text-muted-foreground/70"
            : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function ProposalDetailClient({ id }: ProposalDetailClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();
  const [isSending, setIsSending] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const { data: proposal } = useQuery<Proposal>({
    queryKey: queryKeys.proposals.detail(id),
    queryFn: async () => {
      const res = await fetch(`/api/proposals/${id}`);
      if (!res.ok) throw new Error("Failed to load proposal");
      return res.json();
    },
  });

  const { data: caseStudies = [] } = useQuery<CaseStudy[]>({
    queryKey: queryKeys.caseStudies.current(),
    queryFn: async () => {
      const res = await fetch("/api/case-studies");
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!proposal?.case_study_refs?.length,
  });

  useRealtimeInvalidation(["proposals"]);

  async function handleDownloadPdf() {
    if (!proposal) return;
    setIsDownloading(true);
    try {
      const res = await fetch("/api/proposals/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId: proposal.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.error === "upgrade_required") {
          toast.error("Proposals PDF export is a Pro feature.");
          router.push("/upgrade");
          return;
        }
        toast.error(json.error ?? "Failed to generate PDF");
        return;
      }
      const path = json.pdf_url as string | undefined;
      if (path) {
        const signRes = await fetch(
          `/api/pdf/signed-url?path=${encodeURIComponent(path)}`
        );
        if (signRes.ok) {
          const { url } = await signRes.json();
          window.open(url, "_blank");
        } else {
          toast.success("PDF generated");
        }
      } else {
        toast.success("PDF generated");
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals.detail(id) });
    } catch {
      toast.error("Failed to generate PDF");
    } finally {
      setIsDownloading(false);
    }
  }

  async function handleCopyLink() {
    if (!proposal) return;
    setIsRotating(true);
    try {
      const res = await fetch(`/api/proposals/${proposal.id}/rotate-token`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to generate link");
        return;
      }
      const url = `${window.location.origin}/proposals/view/${json.view_token}`;
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals.detail(id) });
    } finally {
      setIsRotating(false);
    }
  }

  async function handleSend() {
    setIsSending(true);
    try {
      const res = await fetch("/api/proposals/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal_id: id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error(body.error ?? "Failed to send proposal.");
        return;
      }
      toast.success("Proposal sent");
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals.all });
    } finally {
      setIsSending(false);
    }
  }

  function handleDelete() {
    if (!confirm("Delete this proposal? This cannot be undone.")) return;
    setIsDeleting(true);
    startTransition(async () => {
      try {
        await fetch(`/api/proposals/${id}`, { method: "DELETE" });
        router.push("/proposals");
      } finally {
        setIsDeleting(false);
      }
    });
  }

  if (!proposal) return null;

  const attachedCaseStudies = caseStudies.filter((cs) =>
    proposal.case_study_refs?.includes(cs.id)
  );

  const totalAmount =
    proposal.milestones?.reduce((sum, m) => sum + (m.amount ?? 0), 0) ?? 0;

  const slug = proposal.title.toLowerCase().replace(/\s+/g, "_");

  const showAnalytics =
    proposal.status === "sent" ||
    proposal.status === "viewed" ||
    proposal.status === "accepted";

  return (
    <div className="flex flex-col gap-5">
      {/* Breadcrumb strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border/50 pb-3">
        <div className="flex flex-col gap-0.5">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground/80">
            ~/payshield/proposals/<span className="text-primary">{slug}</span>
          </p>
          <p className="flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // created {formatDate(proposal.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/proposals" className={ghostBtnClass}>
            ← $ back
          </Link>
          <ProposalStatusBadge status={proposal.status} />
          <button
            type="button"
            onClick={handleCopyLink}
            disabled={isRotating}
            className={ghostBtnClass}
          >
            {isRotating
              ? "$ rotating..."
              : linkCopied
              ? "$ copied ✓"
              : "$ copy_link"}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className={ghostBtnClass}
          >
            {isDownloading ? "$ generating..." : "$ download_pdf ↓"}
          </button>
          {proposal.status === "draft" && (
            <button
              type="button"
              onClick={handleSend}
              disabled={isSending}
              className={primaryBtnClass}
            >
              {isSending ? "$ sending..." : "$ send_to_client"}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </button>
          )}
          {(proposal.status === "sent" || proposal.status === "viewed") && (
            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className={primaryBtnClass}
            >
              $ convert_to_contract
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </button>
          )}
          {proposal.status === "accepted" && proposal.auto_generated_contract_id && (
            <Link
              href={`/contracts/${proposal.auto_generated_contract_id}`}
              className={ghostBtnClass}
            >
              $ view_contract →
            </Link>
          )}
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className={destructiveBtnClass}
          >
            {isDeleting ? "$ deleting..." : "$ delete"}
          </button>
        </div>
      </div>

      {/* Title */}
      <h1 className="text-[clamp(1.25rem,2.4vw,1.75rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
        {proposal.title}
        <span className="text-muted-foreground">.</span>
      </h1>

      {/* Bento grid */}
      <div className="grid gap-5 lg:grid-cols-6">
        {/* Client - small */}
        <TerminalCard className="lg:col-span-2">
          <WindowChrome
            title={`~/proposals/${slug}/client`}
            tag="client"
            tagTone="primary"
          />
          <div className="p-5">
            {proposal.client ? (
              <div className="flex flex-col gap-1.5">
                <Link
                  href={`/clients/${proposal.client.id}`}
                  className="font-[family-name:var(--font-tech-mono)] text-[12px] font-semibold uppercase tracking-wider text-primary/90 hover:text-primary"
                >
                  {proposal.client.name}
                </Link>
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // {proposal.client.email}
                </p>
              </div>
            ) : (
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // no client linked
              </p>
            )}
          </div>
        </TerminalCard>

        {/* Timeline - wide */}
        <TerminalCard className="lg:col-span-4">
          <WindowChrome
            title={`~/proposals/${slug}/timeline`}
            tag="timeline"
            tagTone="tertiary"
          />
          <div className="p-5">
            {showAnalytics ||
            proposal.timeline_weeks ||
            proposal.expires_at ? (
              <div className="rounded-md border border-border/60 bg-background/30 px-4 py-2">
                {proposal.sent_at && (
                  <StatRow label="sent" value={formatDate(proposal.sent_at)} />
                )}
                {proposal.viewed_at && (
                  <StatRow
                    label="viewed"
                    value={formatDate(proposal.viewed_at)}
                    tone="primary"
                  />
                )}
                {proposal.time_spent_seconds &&
                  proposal.time_spent_seconds > 0 && (
                    <StatRow
                      label="time_spent"
                      value={`${Math.round(proposal.time_spent_seconds / 60)} min`}
                      tone="muted"
                    />
                  )}
                {proposal.timeline_weeks && (
                  <StatRow
                    label="duration"
                    value={`${proposal.timeline_weeks} ${proposal.timeline_weeks === 1 ? "week" : "weeks"}`}
                  />
                )}
                {proposal.expires_at && (
                  <StatRow
                    label="expires_at"
                    value={formatDate(proposal.expires_at)}
                    tone="muted"
                  />
                )}
              </div>
            ) : (
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // no activity yet
              </p>
            )}
          </div>
        </TerminalCard>

        {/* Scope - wide */}
        {(proposal.intro || proposal.scope) && (
          <TerminalCard className="lg:col-span-6">
            <WindowChrome
              title={`~/proposals/${slug}/scope`}
              tag="scope"
              tagTone="primary"
            />
            <div className="flex flex-col gap-4 p-5">
              {proposal.intro && (
                <div className="flex flex-col gap-2">
                  <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/70">
                    // introduction
                  </p>
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/85">
                    {proposal.intro}
                  </p>
                </div>
              )}
              {proposal.scope && (
                <div className="flex flex-col gap-2">
                  <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/70">
                    // scope_of_work
                  </p>
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/85">
                    {proposal.scope}
                  </p>
                </div>
              )}
            </div>
          </TerminalCard>
        )}

        {/* Milestones - wide */}
        {proposal.milestones && proposal.milestones.length > 0 && (
          <TerminalCard
            className={attachedCaseStudies.length > 0 ? "lg:col-span-4" : "lg:col-span-6"}
          >
            <WindowChrome
              title={`~/proposals/${slug}/milestones`}
              tag={`${proposal.milestones.length}`}
              tagTone="primary"
            />
            <div className="p-5">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse font-[family-name:var(--font-tech-mono)]">
                  <thead>
                    <tr className="border-b border-border/60 bg-background/30">
                      {["› title", "› deliverable", "› due", "› amount"].map((h) => (
                        <th
                          key={h}
                          className="px-3 py-2 text-left text-[9px] uppercase tracking-widest text-muted-foreground/60"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {proposal.milestones.map((m, i) => (
                      <tr
                        key={i}
                        className="border-b border-border/30 last:border-b-0"
                      >
                        <td className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-foreground/90">
                          [#{String(i + 1).padStart(2, "0")}] {m.title}
                        </td>
                        <td className="px-3 py-2.5 text-[10px] uppercase tracking-widest text-muted-foreground/80">
                          {m.deliverable || "--"}
                        </td>
                        <td className="px-3 py-2.5 text-[10px] uppercase tracking-widest text-muted-foreground/80">
                          {m.due_date ? formatDate(m.due_date) : "--"}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[11px] font-semibold text-primary">
                          {formatCurrency(m.amount)}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t border-border/60 bg-background/30">
                      <td
                        colSpan={3}
                        className="px-3 py-2.5 text-right text-[10px] uppercase tracking-widest text-muted-foreground/70"
                      >
                        // total
                      </td>
                      <td className="px-3 py-2.5 text-right text-[12px] font-semibold text-foreground">
                        {formatCurrency(totalAmount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </TerminalCard>
        )}

        {/* Case Studies - small */}
        {attachedCaseStudies.length > 0 && (
          <TerminalCard className="lg:col-span-2">
            <WindowChrome
              title={`~/proposals/${slug}/case_studies`}
              tag={`${attachedCaseStudies.length}`}
              tagTone="muted"
            />
            <div className="flex flex-col gap-3 p-5">
              {attachedCaseStudies.map((cs) => (
                <div
                  key={cs.id}
                  className="rounded-md border border-border/60 bg-background/30 p-3"
                >
                  <p className="font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-wider text-foreground">
                    {cs.title}
                  </p>
                  {cs.result_metric && (
                    <p className="mt-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-tertiary">
                      // {cs.result_metric}
                    </p>
                  )}
                  {cs.client_industry && (
                    <p className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                      // {cs.client_industry}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </TerminalCard>
        )}
      </div>

      <ContractWizardDialog
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        proposal={proposal}
      />
    </div>
  );
}
