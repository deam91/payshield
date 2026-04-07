"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { fetchClients } from "@/lib/supabase/queries";
import { queryKeys } from "@/lib/query";
import { ContractForm } from "./contract-form";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { WindowChrome } from "@/components/shared/terminal";
import type { Proposal, SubscriptionTier } from "@/types";

interface ContractWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposal: Proposal;
}

interface WizardContext {
  tier: SubscriptionTier;
  providerName: string;
}

export function ContractWizardDialog({
  open,
  onOpenChange,
  proposal,
}: ContractWizardDialogProps) {
  const router = useRouter();
  const supabase = createClient();

  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: queryKeys.clients.list(),
    queryFn: () => fetchClients(supabase),
    enabled: open,
  });

  const { data: context, isLoading: contextLoading } = useQuery<WizardContext>({
    queryKey: ["contract-wizard", "context"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return { tier: "free", providerName: "" };

      const [{ data: sub }, { data: profile }] = await Promise.all([
        supabase
          .from("subscription_details")
          .select("subscription_tier")
          .eq("user_id", user.id)
          .single(),
        supabase
          .from("profiles")
          .select("business_name, display_name")
          .eq("id", user.id)
          .single(),
      ]);

      const tier = ((sub as { subscription_tier: string } | null)
        ?.subscription_tier ?? "free") as SubscriptionTier;
      const providerName =
        (profile as { business_name: string | null; display_name: string | null } | null)
          ?.business_name ??
        (profile as { business_name: string | null; display_name: string | null } | null)
          ?.display_name ??
        "";

      return { tier, providerName };
    },
    enabled: open,
  });

  const isLoading = clientsLoading || contextLoading;

  function handleCreated(contractId: string) {
    onOpenChange(false);
    toast.success("Contract created");
    router.push(`/contracts/${contractId}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] w-[92vw] max-w-[1100px] flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl ring-0 sm:max-w-[1100px]"
      >
        <WindowChrome
          title="~/payshield/contracts/wizard.from_proposal"
          tag={isLoading ? "loading" : "wizard"}
          tagTone={isLoading ? "muted" : "primary"}
          live={isLoading}
        />

        <div className="flex-1 overflow-y-auto p-5">
          <p className="mb-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // pick a template and customize terms · milestones sync from proposal
          </p>

          {isLoading || !context ? (
            <div className="flex items-center justify-center py-16">
              <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-primary">
                $ loading_wizard<span className="animate-pulse">...</span>
              </p>
            </div>
          ) : (
            <ContractForm
              clients={clients}
              tier={context.tier}
              providerName={context.providerName}
              proposalId={proposal.id}
              initialMilestones={proposal.milestones ?? []}
              initialClientId={proposal.client_id ?? ""}
              initialTitle={proposal.title}
              onCreated={handleCreated}
              bare
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
