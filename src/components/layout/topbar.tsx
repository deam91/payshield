import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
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
  const isFree = profile?.subscription_tier === "free";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-white px-6">
      <div className="text-sm font-medium text-foreground">{businessName}</div>

      <div className="flex items-center gap-3">
        {isFree && (
          <Link
            href="/upgrade"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-[#4C6FFF] hover:bg-[#4C6FFF]/90"
            )}
          >
            Upgrade to Pro
          </Link>
        )}

        <Avatar size="sm">
          <AvatarFallback>
            {profile ? getInitials(profile) : "?"}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
