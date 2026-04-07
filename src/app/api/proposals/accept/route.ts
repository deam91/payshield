import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import type { Proposal } from "@/types";

export async function POST(request: Request) {
  try {
    const { proposal_id } = await request.json();

    if (!proposal_id) {
      return NextResponse.json(
        { error: "proposal_id is required" },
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
      .eq("id", proposal_id)
      .eq("user_id", user.id)
      .single();

    if (proposalErr || !proposalData) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 }
      );
    }

    const proposal = proposalData as Proposal;

    // Guard: only accept proposals that are in a receivable state
    if (!["sent", "viewed"].includes(proposal.status)) {
      if (proposal.status === "accepted" && proposal.auto_generated_contract_id) {
        // Already accepted — return the existing contract instead of creating a duplicate
        return NextResponse.json({ contract_id: proposal.auto_generated_contract_id });
      }
      return NextResponse.json(
        { error: `Proposal cannot be accepted (status: ${proposal.status})` },
        { status: 409 }
      );
    }

    // Build contract markdown from scope + milestones
    const milestonesText =
      proposal.milestones && proposal.milestones.length > 0
        ? proposal.milestones
            .map(
              (m, i) =>
                `### Milestone ${i + 1}: ${m.title}\n- Deliverable: ${m.deliverable}\n- Due: ${m.due_date ?? "TBD"}\n- Amount: $${m.amount}`
            )
            .join("\n\n")
        : "";

    const contentMd = [
      `# ${proposal.title}`,
      "",
      proposal.scope ? `## Scope of Work\n\n${proposal.scope}` : "",
      milestonesText ? `## Milestones\n\n${milestonesText}` : "",
      "",
      `*Auto-generated from proposal accepted on ${new Date().toLocaleDateString()}*`,
    ]
      .filter((line) => line !== null)
      .join("\n\n");

    // Create contract
    const { data: contract, error: contractErr } = await supabase
      .from("contracts")
      .insert({
        user_id: user.id,
        client_id: proposal.client_id,
        title: proposal.title,
        content_md: contentMd,
      })
      .select("id")
      .single();

    if (contractErr || !contract) {
      return NextResponse.json(
        { error: contractErr?.message ?? "Failed to create contract" },
        { status: 500 }
      );
    }

    // Create contract_details with milestones
    const { error: detailsErr } = await supabase
      .from("contract_details")
      .insert({
        contract_id: contract.id,
        user_id: user.id,
        proposal_id: proposal.id,
        milestones: proposal.milestones ?? [],
        clauses: [],
        versions: [],
      });

    if (detailsErr) {
      // Non-fatal — contract still created
      console.error("Failed to create contract_details:", detailsErr.message);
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
        contract_id: contract.id,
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
        // Non-fatal — user can still add milestones manually from project detail
        console.error("Failed to insert milestone rows:", milestonesErr.message);
      }
    }

    // Mark proposal as accepted
    const { error: updateErr } = await supabase
      .from("proposals")
      .update({
        status: "accepted",
        accepted_at: new Date().toISOString(),
        auto_generated_contract_id: contract.id,
      })
      .eq("id", proposal_id)
      .eq("user_id", user.id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // Notify user
    await createNotification(supabase, {
      userId: user.id,
      type: "proposal_accepted",
      title: "Proposal accepted — contract created",
      message: `"${proposal.title}" was accepted. A contract has been created and is ready to review.`,
      resourceType: "contract",
      resourceId: contract.id,
    });

    return NextResponse.json({ contract_id: contract.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
