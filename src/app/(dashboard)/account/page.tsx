import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountContent } from "@/components/account/account-content";

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <AccountContent userId={user.id} userEmail={user.email ?? null} />;
}
