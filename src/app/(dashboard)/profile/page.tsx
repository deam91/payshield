import { ProfileEditClient } from "@/components/profile/profile-edit-client";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const metadata = {
  title: "My Profile",
};

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, subscription_tier")
    .eq("id", user.id)
    .single();

  const tier = (profile?.subscription_tier as "free" | "pro") ?? "free";

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-lg font-semibold text-foreground">My Profile</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your public freelancer profile, specialty tags, and case studies.
        </p>
      </div>
      <ProfileEditClient userId={user.id} tier={tier} />
    </div>
  );
}
