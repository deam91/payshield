import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TimePageClient } from "@/components/time/time-page-client";

export default async function TimePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <TimePageClient userId={user.id} />;
}
