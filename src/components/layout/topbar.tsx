import Link from "next/link";
import { Search, Bell, HelpCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

function getInitials(profile: Profile): string {
  const name = profile.display_name || profile.business_name || profile.email;
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export async function Topbar() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Profile | null = null;

  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    profile = data as Profile | null;
  }

  const businessName = profile?.business_name || "My Business";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between px-8 bg-background/80 backdrop-blur-md">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {businessName}
        </h1>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative">
          <span className="absolute inset-y-0 left-3 flex items-center text-muted-foreground">
            <Search className="size-4" />
          </span>
          <input
            type="text"
            placeholder="Search ledger..."
            className="bg-surface-highest border-none rounded-full py-1.5 pl-10 pr-4 text-sm w-64 focus:ring-2 focus:ring-primary/40 transition-all"
          />
        </div>

        <div className="flex items-center gap-4 text-muted-foreground">
          <button className="hover:text-foreground transition-colors">
            <Bell className="size-5" />
          </button>
          <button className="hover:text-foreground transition-colors">
            <HelpCircle className="size-5" />
          </button>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-medium ring-2 ring-primary/20">
            {profile ? getInitials(profile) : "?"}
          </div>
        </div>
      </div>
    </header>
  );
}
