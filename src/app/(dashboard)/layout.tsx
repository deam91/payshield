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
    <div className="min-h-screen bg-background">
      <Sidebar profile={typedProfile} />
      <div className="md:pl-64 bg-sidebar min-h-screen">
        <div className="mt-2 ml-2 rounded-tl-xl border-t border-l border-white bg-background min-h-[calc(100vh-0.5rem)]">
          <Topbar />
          <main className="p-6"><DashboardShell>{children}</DashboardShell></main>
        </div>
      </div>
    </div>
  );
}
