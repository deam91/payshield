"use client";

import Link from "next/link";
import { useState } from "react";
import { useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProposalStatusBadge } from "./proposal-status-badge";
import { formatDate } from "@/lib/utils";
import { PlusIcon, TrashIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import type { Proposal, ProposalStatus, SubscriptionTier } from "@/types";

const STATUS_TABS: { label: string; value: ProposalStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Accepted", value: "accepted" },
  { label: "Declined", value: "declined" },
];

interface ProposalsPageClientProps {
  tier: SubscriptionTier;
}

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
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Proposals</h1>
            <p className="text-sm text-muted-foreground">
              Create and send professional proposals to your clients
            </p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <LockClosedIcon className="size-6 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <p className="font-semibold">Proposals are a Pro feature</p>
            <p className="text-sm text-muted-foreground">
              Upgrade to Pro to create proposals, track views, and auto-generate
              contracts.
            </p>
          </div>
          <Button
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            render={<Link href="/upgrade" />}
          >
            Upgrade to Pro
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Proposals</h1>
          <p className="text-sm text-muted-foreground">
            {proposals.length}{" "}
            {proposals.length === 1 ? "proposal" : "proposals"}
          </p>
        </div>
        <Button
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          render={<Link href="/proposals/new" />}
        >
          <PlusIcon className="size-4" data-icon="inline-start" />
          New Proposal
        </Button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 border-b">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`px-3 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.value
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {proposals.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center gap-3">
          <p className="text-sm text-muted-foreground">No proposals yet.</p>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/proposals/new" />}
          >
            Create your first proposal
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {proposals.map((proposal) => (
                <TableRow key={proposal.id}>
                  <TableCell>
                    <Link
                      href={`/proposals/${proposal.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {proposal.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {proposal.client?.name ?? (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <ProposalStatusBadge status={proposal.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(proposal.created_at)}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={deletingId === proposal.id}
                      onClick={() => handleDelete(proposal.id)}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <TrashIcon className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
