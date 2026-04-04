import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { MatchesPageClient } from "@/components/matching/matches-page-client";
import type { Match } from "@/types";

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
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-lg font-semibold text-foreground">Matches</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Projects matched to your specialty profile.
        </p>
      </div>
      <MatchesPageClient initialMatches={(matches as Match[]) ?? []} />
    </div>
  );
}
