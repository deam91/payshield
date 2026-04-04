import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications";
import { triggerEmbedding } from "@/lib/embeddings";

/**
 * After a contract reaches `signed_by_both`, automatically create a project
 * and milestones from the contract_details satellite row.
 *
 * Safe to call multiple times — bails out if a project for this contract
 * already exists.
 */
export async function autoCreateProjectFromContract(
  supabase: SupabaseClient,
  contractId: string,
  userId: string,
  contractTitle: string
): Promise<void> {
  try {
    // Check whether a project for this contract already exists
    const { data: existingProject } = await supabase
      .from("projects")
      .select("id")
      .eq("contract_id", contractId)
      .maybeSingle();

    if (existingProject) return;

    // Fetch contract_details for milestones
    const { data: details } = await supabase
      .from("contract_details")
      .select("milestones, proposal_id, revision_limit")
      .eq("contract_id", contractId)
      .maybeSingle();

    if (!details?.milestones?.length) return;

    // Fetch contract for client_id
    const { data: contract } = await supabase
      .from("contracts")
      .select("client_id, user_id")
      .eq("id", contractId)
      .single();

    if (!contract) return;

    // Create project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        client_id: contract.client_id ?? null,
        name: contractTitle,
        contract_id: contractId,
        status: "active",
        rate_type: "fixed",
      })
      .select("id")
      .single();

    if (projectError || !project) {
      console.error("auto-project: failed to create project", projectError?.message);
      return;
    }

    // Create milestones
    const milestoneRows = details.milestones.map(
      (m: { title: string; deliverable: string; due_date: string | null; amount: number }, i: number) => ({
        user_id: userId,
        project_id: project.id,
        contract_id: contractId,
        title: m.title,
        deliverable_description: m.deliverable ?? null,
        due_date: m.due_date ?? null,
        amount: m.amount ?? null,
        display_order: i,
        revision_limit: details.revision_limit ?? null,
        status: "not_started",
      })
    );

    const { error: milestonesError } = await supabase
      .from("milestones")
      .insert(milestoneRows);

    if (milestonesError) {
      console.error("auto-project: failed to insert milestones", milestonesError.message);
      // Project was already created — continue, best-effort
    }

    // Trigger project embedding for AI matching (fire-and-forget)
    triggerEmbedding({
      type: "project",
      id: project.id,
      user_id: userId,
      text: contractTitle,
    });

    // Notify user
    await createNotification(supabase, {
      userId,
      type: "contract_signed_project_created",
      title: "Contract signed — project created",
      message: `"${contractTitle}" is signed. A project with ${details.milestones.length} milestone${details.milestones.length === 1 ? "" : "s"} has been created.`,
      resourceType: "project",
      resourceId: project.id,
    });
  } catch (err) {
    // Non-fatal — log and move on so the webhook still returns 200
    console.error("auto-project: unexpected error", err);
  }
}
