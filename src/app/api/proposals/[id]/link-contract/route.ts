import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import type { Proposal } from "@/types";

/**
 * Marks a proposal as accepted and links it to a contract that the user just
 * created via the contract wizard. Also spins up the operational side that the
 * old auto-accept flow used to do: a project + milestone rows so the work has
 * a place to live.
 *
 * Idempotent: if the proposal is already accepted and already linked to this
 * contract, returns 200 without re-creating the project.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: proposalId } = await params;
    const { contract_id } = await request.json();

    if (!contract_id) {
      return NextResponse.json(
        { error: "contract_id is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: proposalData, error: proposalErr } = await supabase
      .from("proposals")
      .select("*, client:clients(*)")
      .eq("id", proposalId)
      .eq("user_id", user.id)
      .single();

    if (proposalErr || !proposalData) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    const proposal = proposalData as Proposal;

    // Idempotency: already linked to this exact contract, nothing to do.
    if (
      proposal.status === "accepted" &&
      proposal.auto_generated_contract_id === contract_id
    ) {
      return NextResponse.json({ ok: true, already_linked: true });
    }

    // Verify the contract belongs to this user before linking.
    const { data: contract, error: contractErr } = await supabase
      .from("contracts")
      .select("id")
      .eq("id", contract_id)
      .eq("user_id", user.id)
      .single();

    if (contractErr || !contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    // Create project + milestone rows so the work has an operational home
    // (project_detail UI + client portal read from the milestones table).
    const { data: project, error: projectErr } = await supabase
      .from("projects")
      .insert({
        user_id: user.id,
        client_id: proposal.client_id,
        name: proposal.title,
        description: proposal.scope ?? null,
        status: "active",
      })
      .select("id")
      .single();

    if (projectErr || !project) {
      console.error("Failed to create project from proposal:", projectErr?.message);
    } else if (proposal.milestones && proposal.milestones.length > 0) {
      const milestoneRows = proposal.milestones.map((m, index) => ({
        user_id: user.id,
        project_id: project.id,
        contract_id: contract_id,
        title: m.title,
        deliverable_description: m.deliverable ?? null,
        due_date: m.due_date ?? null,
        amount: m.amount ?? null,
        status: "not_started" as const,
        display_order: index,
      }));
      const { error: milestonesErr } = await supabase
        .from("milestones")
        .insert(milestoneRows);
      if (milestonesErr) {
        console.error("Failed to insert milestone rows:", milestonesErr.message);
      }
    }

    // Mark proposal as accepted and link to the contract.
    const { error: updateErr } = await supabase
      .from("proposals")
      .update({
        status: "accepted",
        accepted_at: new Date().toISOString(),
        auto_generated_contract_id: contract_id,
      })
      .eq("id", proposalId)
      .eq("user_id", user.id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await createNotification(supabase, {
      userId: user.id,
      type: "proposal_accepted",
      title: "Proposal accepted — contract created",
      message: `"${proposal.title}" was accepted. The contract is ready to review.`,
      resourceType: "contract",
      resourceId: contract_id,
    });

    return NextResponse.json({ ok: true, contract_id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
