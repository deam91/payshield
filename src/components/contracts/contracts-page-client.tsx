"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchContractsWithClients, fetchUserTier, fetchUsageCounts } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { UpgradeBanner } from "@/components/layout/upgrade-banner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ContractStatusBadge } from "@/components/contracts/contract-status-badge";
import { formatDate } from "@/lib/utils";
import { PlusIcon, DocumentDuplicateIcon } from "@heroicons/react/24/outline";

export function ContractsPageClient() {
  const supabase = createClient();

  const { data: contracts = [] } = useQuery({
    queryKey: queryKeys.contracts.list(),
    queryFn: () => fetchContractsWithClients(supabase),
  });

  const { data: tier } = useQuery({
    queryKey: queryKeys.usage.tier(),
    queryFn: () => fetchUserTier(supabase),
  });

  const { data: counts } = useQuery({
    queryKey: queryKeys.usage.counts(),
    queryFn: () => fetchUsageCounts(supabase),
  });

  useRealtimeInvalidation(["contracts", "contract_workflow"]);

  const showUpgradeBanner = tier === "free" && counts && counts.contracts >= 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contracts</h1>
          <p className="text-sm text-muted-foreground">
            {contracts.length === 0
              ? "Draft and send contracts to protect your work"
              : `${contracts.length} ${contracts.length === 1 ? "contract" : "contracts"}`}
          </p>
        </div>
        <Button
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          render={<Link href="/contracts/new" />}
        >
          <PlusIcon className="size-4" data-icon="inline-start" />
          New Contract
        </Button>
      </div>

      {showUpgradeBanner && (
        <UpgradeBanner
          message={`You've used your 1 free contract this month. Upgrade for unlimited.`}
          feature="contracts"
        />
      )}

      {contracts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <DocumentDuplicateIcon className="size-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium mb-1">No contracts yet</p>
          <p className="text-sm text-muted-foreground mb-4">
            Protect your work with a contract before starting a project.
          </p>
          <Button
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            render={<Link href="/contracts/new" />}
          >
            <PlusIcon className="size-4" data-icon="inline-start" />
            Create Contract
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.map((contract) => (
                <TableRow key={contract.id}>
                  <TableCell>
                    <Link
                      href={`/contracts/${contract.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {contract.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {contract.client?.name ?? (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground capitalize">
                    {contract.template_used?.replace(/-/g, " ") ?? "--"}
                  </TableCell>
                  <TableCell>
                    <ContractStatusBadge status={contract.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(contract.created_at)}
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
