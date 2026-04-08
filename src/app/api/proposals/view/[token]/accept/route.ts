import { createNotification } from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Proposal } from "@/types";
import { NextResponse } from "next/server";

// Public endpoint - client accepts via token link, no login required.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const admin = createAdminClient();

    const { data: proposalData, error: proposalErr } = await admin
      .from("proposals")
      .select("*, client:clients(*)")
      .eq("view_token", token)
      .single();

    if (proposalErr || !proposalData) {
      console.error("[proposal/view/accept] proposal lookup failed", proposalErr?.message);
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    const proposal = proposalData as Proposal;

    if (!["sent", "viewed"].includes(proposal.status)) {
      if (proposal.status === "accepted" && proposal.auto_generated_contract_id) {
        return NextResponse.json({ accepted: true });
      }
      return NextResponse.json(
        { error: `Proposal cannot be accepted (status: ${proposal.status})` },
        { status: 409 }
      );
    }

    // Build contract markdown from scope + milestones
    const milestonesText =
      proposal.milestones?.length > 0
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
      `*Accepted by client on ${new Date().toLocaleDateString()}*`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const { data: contract, error: contractErr } = await admin
      .from("contracts")
      .insert({
        user_id: proposal.user_id,
        client_id: proposal.client_id,
        title: proposal.title,
        content_md: contentMd,
      })
      .select("id")
      .single();

    if (contractErr || !contract) {
      console.error("[proposal/view/accept] contract creation failed", contractErr?.message);
      return NextResponse.json(
        { error: contractErr?.message ?? "Failed to create contract" },
        { status: 500 }
      );
    }

    // Create contract_details with milestones
    const { error: detailsErr } = await admin.from("contract_details").insert({
      contract_id: contract.id,
      user_id: proposal.user_id,
      proposal_id: proposal.id,
      milestones: proposal.milestones ?? [],
      clauses: [],
      versions: [],
    });
    if (detailsErr) {
      console.error("[proposal/view/accept] contract_details failed (non-fatal)", detailsErr.message);
    }

    // Create project + milestone rows so the freelancer's UI and the client portal
    // have real milestone records to display.
    const { data: project, error: projectErr } = await admin
      .from("projects")
      .insert({
        user_id: proposal.user_id,
        client_id: proposal.client_id,
        name: proposal.title,
        description: proposal.scope ?? null,
        status: "active",
      })
      .select("id")
      .single();

    if (projectErr || !project) {
      console.error("[proposal/view/accept] project creation failed (non-fatal)", projectErr?.message);
    } else if (proposal.milestones && proposal.milestones.length > 0) {
      const milestoneRows = proposal.milestones.map((m, index) => ({
        user_id: proposal.user_id,
        project_id: project.id,
        contract_id: contract.id,
        title: m.title,
        deliverable_description: m.deliverable ?? null,
        due_date: m.due_date ?? null,
        amount: m.amount ?? null,
        status: "not_started" as const,
        display_order: index,
      }));
      const { error: milestonesErr } = await admin
        .from("milestones")
        .insert(milestoneRows);
      if (milestonesErr) {
        console.error("[proposal/view/accept] milestone rows failed (non-fatal)", milestonesErr.message);
      }
    }

    // Mark proposal as accepted
    const { error: updateErr } = await admin
      .from("proposals")
      .update({
        status: "accepted",
        accepted_at: new Date().toISOString(),
        auto_generated_contract_id: contract.id,
      })
      .eq("view_token", token);

    if (updateErr) {
      console.error("[proposal/view/accept] proposal update failed", updateErr.message);
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // Notify the freelancer
    await createNotification(admin, {
      userId: proposal.user_id,
      type: "proposal_accepted",
      title: "Proposal accepted by client",
      message: `"${proposal.title}" was accepted by ${proposal.client?.name ?? "your client"}. A contract has been created and is ready to review.`,
      resourceType: "contract",
      resourceId: contract.id,
    });

    return NextResponse.json({ accepted: true, contract_id: contract.id });
  } catch (err) {
    console.error("[proposal/view/accept] unhandled error", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
