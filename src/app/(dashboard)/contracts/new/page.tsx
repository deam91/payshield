import { ContractForm } from "@/components/contracts/contract-form";
import { createClient } from "@/lib/supabase/server";
import type { Client, SubscriptionTier } from "@/types";

export const metadata = {
  title: "New Contract",
};

export default async function NewContractPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: clients }, { data: sub }, { data: profile }] = await Promise.all([
    supabase.from("clients").select("*").order("name", { ascending: true }),
    user
      ? supabase
          .from("subscription_details")
          .select("subscription_tier")
          .eq("user_id", user.id)
          .single()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from("profiles")
          .select("business_name, display_name")
          .eq("id", user.id)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const typedClients = (clients ?? []) as Client[];
  const tier = ((sub as { subscription_tier: string } | null)?.subscription_tier ?? "free") as SubscriptionTier;
  const providerName =
    (profile as { business_name: string | null; display_name: string | null } | null)?.business_name ??
    (profile as { business_name: string | null; display_name: string | null } | null)?.display_name ??
    "";

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //04.new - contracts.draft
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          New <span className="text-primary">contract</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // pick_template · scope · milestones · terms · clauses · review
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </p>
      </div>
      <ContractForm clients={typedClients} tier={tier} providerName={providerName} />
    </div>
  );
}
