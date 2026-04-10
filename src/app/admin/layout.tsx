import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import type { ReactNode } from "react";

export const metadata = { title: "Admin · PayShield" };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (!isAdminEmail(user.email)) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface-low/50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold">PayShield · Admin</span>
            <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              internal
            </span>
          </div>
          <nav className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <a href="/admin/waitlist" className="hover:text-foreground">
              Waitlist
            </a>
            <a href="/admin/feedback" className="hover:text-foreground">
              Feedback
            </a>
            <a href="/dashboard" className="hover:text-foreground">
              ← App
            </a>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
