"use client";

import { ContractStatusBadge } from "@/components/contracts/contract-status-badge";
import { UpgradeBanner } from "@/components/layout/upgrade-banner";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchContractsWithClients, fetchUsageCounts, fetchUserTier } from "@/lib/supabase/queries";
import { formatDate } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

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
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          //{" "}
          {contracts.length === 0
            ? "no contracts · draft one to protect your work"
            : `${contracts.length} ${contracts.length === 1 ? "contract" : "contracts"} · last_updated_now`}
        </p>
        <Link
          href="/contracts/new"
          className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
        >
          $ new_contract
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </div>

      {showUpgradeBanner && (
        <UpgradeBanner
          feature="contract_limit"
          headline="Lock in your next contract before the work starts"
          message="You've used your 1 free contract this month — Pro unlocks unlimited contracts plus the clause library and AI plain-language summaries."
        />
      )}

      {/* Body */}
      <TerminalCard>
        <WindowChrome
          title="~/payshield/contracts"
          tag={contracts.length > 0 ? `${contracts.length}` : "empty"}
          tagTone={contracts.length > 0 ? "primary" : "muted"}
          live={contracts.length > 0}
        />
        {contracts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
              $ no_contracts_yet
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // draft one to protect your work before starting a project
            </p>
            <Link
              href="/contracts/new"
              className="group glow-primary mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
            >
              $ create_contract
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
                  {["› title", "› client", "› template", "› status", "› created"].map((h) => (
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
                {contracts.map((contract) => (
                  <tr
                    key={contract.id}
                    className="group border-b border-border/30 border-l-2 border-l-transparent transition-colors last:border-b-0 hover:border-l-primary/60 hover:bg-background/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/contracts/${contract.id}`}
                        className="text-[11px] font-semibold uppercase tracking-wider text-primary/90 hover:text-primary"
                      >
                        {contract.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-foreground/85">
                      {contract.client?.name ?? (
                        <span className="text-muted-foreground/50">--</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-muted-foreground/80">
                      {contract.template_used?.replace(/-/g, "_") ?? (
                        <span className="text-muted-foreground/50">--</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <ContractStatusBadge status={contract.status} />
                    </td>
                    <td className="px-4 py-3 text-[11px] uppercase tracking-widest text-muted-foreground/80">
                      {formatDate(contract.created_at)}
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
