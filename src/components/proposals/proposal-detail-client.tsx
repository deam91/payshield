"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProposalStatusBadge } from "./proposal-status-badge";
import { formatDate, formatCurrency } from "@/lib/utils";
import {
  ArrowLeftIcon,
  PaperAirplaneIcon,
  CheckIcon,
  TrashIcon,
  ArrowPathIcon,
  LinkIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import type { Proposal, CaseStudy } from "@/types";
import { toast } from "sonner";

interface ProposalDetailClientProps {
  id: string;
}

export function ProposalDetailClient({ id }: ProposalDetailClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();
  const [isSending, setIsSending] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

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
      const res = await fetch(`/api/proposals/${proposal.id}/rotate-token`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to generate link"); return; }
      const url = `${window.location.origin}/proposals/view/${json.view_token}`;
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals.detail(id) });
    } finally {
      setIsRotating(false);
    }
  }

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

  const attachedCaseStudies = caseStudies.filter((cs) =>
    proposal?.case_study_refs?.includes(cs.id)
  );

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

  async function handleAccept() {
    setIsAccepting(true);
    try {
      const res = await fetch("/api/proposals/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal_id: id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error(body.error ?? "Failed to accept proposal.");
        return;
      }
      const data = await res.json();
      router.push(`/contracts/${data.contract_id}`);
    } finally {
      setIsAccepting(false);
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

  const totalAmount = proposal.milestones?.reduce(
    (sum, m) => sum + (m.amount ?? 0),
    0
  ) ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/proposals"
            className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <ArrowLeftIcon className="size-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {proposal.title}
              </h1>
              <ProposalStatusBadge status={proposal.status} />
            </div>
            <p className="text-sm text-muted-foreground ml-0.5 mt-0.5">
              Created {formatDate(proposal.created_at)}
              {proposal.client && (
                <>
                  {" · "}
                  <Link
                    href={`/clients/${proposal.client.id}`}
                    className="text-primary hover:underline"
                  >
                    {proposal.client.name}
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            variant="outline"
            onClick={handleCopyLink}
            disabled={isRotating}
            title="Generate and copy client link"
          >
            {isRotating ? (
              <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
            ) : (
              <LinkIcon className="size-4" data-icon="inline-start" />
            )}
            {linkCopied ? "Copied!" : "Copy Link"}
          </Button>
          {proposal.status === "draft" && (
            <Button
              onClick={handleSend}
              disabled={isSending}
              className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            >
              {isSending ? (
                <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
              ) : (
                <PaperAirplaneIcon className="size-4" data-icon="inline-start" />
              )}
              Send Proposal
            </Button>
          )}
          {(proposal.status === "sent" || proposal.status === "viewed") && (
            <Button
              onClick={handleAccept}
              disabled={isAccepting}
              className="bg-tertiary/20 text-tertiary hover:bg-tertiary/30 border-0"
            >
              {isAccepting ? (
                <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
              ) : (
                <CheckIcon className="size-4" data-icon="inline-start" />
              )}
              Mark as Accepted
            </Button>
          )}
          {proposal.status === "accepted" &&
            proposal.auto_generated_contract_id && (
              <Button
                variant="outline"
                render={
                  <Link
                    href={`/contracts/${proposal.auto_generated_contract_id}`}
                  />
                }
              >
                View Contract
              </Button>
            )}
          <Button
            variant="outline"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            title="Download PDF"
          >
            {isDownloading ? (
              <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
            ) : (
              <ArrowDownTrayIcon className="size-4" data-icon="inline-start" />
            )}
            PDF
          </Button>
          <Button
            variant="ghost"
            disabled={isDeleting}
            onClick={handleDelete}
            className="text-muted-foreground hover:text-destructive"
          >
            <TrashIcon className="size-4" />
          </Button>
        </div>
      </div>

      {/* Analytics row for sent proposals */}
      {(proposal.status === "sent" ||
        proposal.status === "viewed" ||
        proposal.status === "accepted") && (
        <div className="flex items-center gap-4 rounded-lg border bg-muted/30 px-4 py-2.5 text-sm text-muted-foreground">
          {proposal.viewed_at ? (
            <>
              <span>Viewed · Last viewed {formatDate(proposal.viewed_at)}</span>
              {proposal.time_spent_seconds && proposal.time_spent_seconds > 0 && (
                <span>
                  · {Math.round(proposal.time_spent_seconds / 60)} min spent
                </span>
              )}
            </>
          ) : (
            <span>Not viewed yet</span>
          )}
          {proposal.sent_at && (
            <span>· Sent {formatDate(proposal.sent_at)}</span>
          )}
        </div>
      )}

      {/* Intro */}
      {proposal.intro && (
        <Card>
          <CardHeader>
            <CardTitle>Introduction</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">
              {proposal.intro}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Scope */}
      {proposal.scope && (
        <Card>
          <CardHeader>
            <CardTitle>Scope of Work</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">
              {proposal.scope}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Milestones */}
      {proposal.milestones && proposal.milestones.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Milestones</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Deliverable</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {proposal.milestones.map((m, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{m.title}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {m.deliverable}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {m.due_date ? formatDate(m.due_date) : "--"}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(m.amount)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="font-semibold text-right pr-4"
                  >
                    Total
                  </TableCell>
                  <TableCell className="font-semibold text-right">
                    {formatCurrency(totalAmount)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Case Studies */}
      {attachedCaseStudies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Case Studies</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {attachedCaseStudies.map((cs) => (
                <div
                  key={cs.id}
                  className="rounded-lg border bg-surface-low p-4 space-y-1"
                >
                  <p className="text-sm font-medium">{cs.title}</p>
                  {cs.result_metric && (
                    <p className="text-xs text-tertiary font-medium">
                      {cs.result_metric}
                    </p>
                  )}
                  {cs.client_industry && (
                    <p className="text-xs text-muted-foreground capitalize">
                      {cs.client_industry}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      {(proposal.timeline_weeks || proposal.expires_at) && (
        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              {proposal.timeline_weeks && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-0.5">
                    Duration
                  </p>
                  <p>
                    {proposal.timeline_weeks}{" "}
                    {proposal.timeline_weeks === 1 ? "week" : "weeks"}
                  </p>
                </div>
              )}
              {proposal.expires_at && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-0.5">
                    Expires
                  </p>
                  <p>{formatDate(proposal.expires_at)}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
