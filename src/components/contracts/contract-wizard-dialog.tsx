"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { fetchClients } from "@/lib/supabase/queries";
import { queryKeys } from "@/lib/query";
import { ContractForm } from "./contract-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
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
      <DialogContent className="w-[90vw] max-w-[90vw] sm:max-w-[90vw] max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle>Create contract from proposal</DialogTitle>
          <DialogDescription>
            Pick a template and customize the terms. Milestones come from the
            proposal and stay in sync.
          </DialogDescription>
        </DialogHeader>

        {isLoading || !context ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <ArrowPathIcon className="size-4 animate-spin mr-2" />
            Loading wizard…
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
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
