import { JetBrains_Mono } from "next/font/google";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";
import { redirect } from "next/navigation";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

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
    <div className={`${techMono.variable} min-h-screen`}>
      <style>{`
        .tech-grid {
          background-image:
            linear-gradient(to right, rgba(184, 195, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(184, 195, 255, 0.055) 1px, transparent 1px);
          background-size: 56px 56px;
        }
        .tech-grid-mask {
          -webkit-mask-image: radial-gradient(ellipse 90% 70% at 50% 0%, black 20%, transparent 75%);
                  mask-image: radial-gradient(ellipse 90% 70% at 50% 0%, black 20%, transparent 75%);
        }
        .mesh-auth {
          background:
            radial-gradient(ellipse 50% 30% at 10% 0%, rgba(184, 195, 255, 0.10), transparent 60%),
            radial-gradient(ellipse 60% 40% at 90% 5%, rgba(109, 113, 232, 0.12), transparent 65%);
        }
        .scanline::before {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            to bottom,
            rgba(255, 255, 255, 0.010) 0px,
            rgba(255, 255, 255, 0.010) 1px,
            transparent 1px,
            transparent 3px
          );
          pointer-events: none;
        }
        .glow-primary {
          box-shadow: 0 0 60px -10px rgba(184, 195, 255, 0.18);
        }
        .glow-destructive {
          box-shadow: 0 0 60px -12px rgba(239, 68, 68, 0.22);
        }
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .caret { animation: blink 1.1s step-end infinite; }
        @keyframes fade-up {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fade-up 0.7s cubic-bezier(0.2, 0.7, 0.1, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .fade-up { animation: none !important; }
          .caret { animation: none !important; }
        }
      `}</style>

      <Sidebar profile={typedProfile} isAdmin={user.app_metadata?.is_admin === true} />
      <div className="md:pl-64 bg-sidebar min-h-screen flex flex-col">
        <div className="scanline relative ml-4 mt-4 mb-0 rounded-tl-2xl overflow-hidden border-t border-l border-white/10 dark:border-white/15 bg-background flex-1">
          <div className="pointer-events-none absolute inset-0 mesh-auth" aria-hidden />
          <div
            className="tech-grid tech-grid-mask pointer-events-none absolute inset-0"
            aria-hidden
          />
          <main className="relative p-6"><DashboardShell>{children}</DashboardShell></main>
        </div>
      </div>
    </div>
  );
}
