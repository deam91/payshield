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
      <div className="md:pl-64 bg-sidebar min-h-screen">
        <div className="ml-2 mt-2 rounded-tl-xl border-t border-l border-border bg-background min-h-screen">
          <Topbar />
          <main className="p-6"><DashboardShell>{children}</DashboardShell></main>
        </div>
      </div>
    </div>
  );
}
