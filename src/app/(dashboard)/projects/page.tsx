import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectsPageClient } from "@/components/projects/projects-page-client";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <ProjectsPageClient userId={user.id} />;
}
