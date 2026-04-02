import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";
import { CommandSearch } from "./command-search";
import { NotificationDropdown } from "./notification-dropdown";
import { ThemeToggle } from "./theme-toggle";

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
        <div className="w-64">
          <CommandSearch />
        </div>

        <div className="flex items-center gap-4 text-muted-foreground">
          <ThemeToggle />
          <NotificationDropdown userId={user?.id ?? ""} />
        </div>
      </div>
    </header>
  );
}
