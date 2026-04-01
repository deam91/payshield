import Link from "next/link";
import { QuestionMarkCircleIcon } from "@heroicons/react/24/outline";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";
import { UserMenu } from "./user-menu";
import { CommandSearch } from "./command-search";
import { NotificationDropdown } from "./notification-dropdown";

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
        <CommandSearch />

        <div className="flex items-center gap-4 text-muted-foreground">
          <NotificationDropdown userId={user?.id ?? ""} />
          <Link href="/help" className="hover:text-foreground transition-colors">
            <QuestionMarkCircleIcon className="size-5" />
          </Link>
          {profile ? (
            <UserMenu profile={profile} />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-medium ring-2 ring-primary/20">
              ?
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
