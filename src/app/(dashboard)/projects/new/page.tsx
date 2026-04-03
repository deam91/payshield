import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProjectForm } from "@/components/projects/project-form";
import { canCreateProject } from "@/lib/tier-limits";
import type { Client, SubscriptionTier } from "@/types";

export default async function NewProjectPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [clientsRes, profileRes, projectCountRes] = await Promise.all([
    supabase.from("clients").select("*").order("name"),
    supabase.from("subscription_details").select("subscription_tier").eq("user_id", user!.id).single(),
    supabase.from("projects").select("id", { count: "exact", head: true }),
  ]);

  const clients = (clientsRes.data ?? []) as Client[];
  const tierData = profileRes.data as { subscription_tier: string } | null;
  const tier = (tierData?.subscription_tier ?? "free") as SubscriptionTier;

  if (!canCreateProject(tier, projectCountRes.count ?? 0)) {
    redirect("/upgrade");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Project</h1>
        <p className="text-sm text-muted-foreground">
          Create a project to organize tasks, track time, and manage expenses.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project Details</CardTitle>
          <CardDescription>
            Fill in the basics to get started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm clients={clients} />
        </CardContent>
      </Card>
    </div>
  );
}
