import { ProposalsPageClient } from "@/components/proposals/proposals-page-client";
import { createClient } from "@/lib/supabase/server";
import type { SubscriptionTier } from "@/types";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Proposals",
};

export default async function ProposalsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: tierData } = await supabase
    .from("subscription_details")
    .select("subscription_tier")
    .eq("user_id", user.id)
    .single();

  const tier = ((tierData?.subscription_tier) ?? "free") as SubscriptionTier;

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //05 - proposals.all
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          Your <span className="text-primary">proposals</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // pitch deals · present scope · convert to contracts
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </p>
      </div>
      <ProposalsPageClient tier={tier} />
    </div>
  );
}
