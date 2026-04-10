import { MatchesPageClient } from "@/components/matching/matches-page-client";
import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/types";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Matches",
};

export default async function MatchesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: matches } = await supabase
    .from("matches")
    .select("*, project:projects(id, name, description)")
    .eq("freelancer_id", user.id)
    .eq("status", "pending")
    .order("match_score", { ascending: false });

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //13 - matches.feed
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          Your <span className="text-primary">matches</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // projects matched to your specialty profile
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </p>
      </div>
      <MatchesPageClient initialMatches={(matches as Match[]) ?? []} />
    </div>
  );
}
