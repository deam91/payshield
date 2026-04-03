import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const typedProfile = profile as Profile | null;

  if (!typedProfile?.tos_accepted_at) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-screen">
      <Sidebar profile={typedProfile} />
      <div className="md:pl-64 bg-sidebar min-h-screen flex flex-col">
        <Topbar />
        <div className="ml-4 mb-0 rounded-tl-2xl border-t border-l border-white/10 dark:border-white/15 bg-background flex-1">
          <main className="p-6"><DashboardShell>{children}</DashboardShell></main>
        </div>
      </div>
    </div>
  );
}
