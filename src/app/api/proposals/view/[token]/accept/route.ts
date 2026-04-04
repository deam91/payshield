import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createNotification } from "@/lib/notifications";
import type { Proposal } from "@/types";

// Public endpoint — client accepts via token link, no login required.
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
        status: "draft",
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
