import { createNotification } from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// Public endpoint - client declines via token link, no login required.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const admin = createAdminClient();

    const { data: proposal, error: proposalErr } = await admin
      .from("proposals")
      .select("id, user_id, title, status, client:clients(name)")
      .eq("view_token", token)
      .single();

    if (proposalErr || !proposal) {
      console.error("[proposal/view/decline] proposal lookup failed", proposalErr?.message);
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    if (!["sent", "viewed"].includes(proposal.status)) {
      return NextResponse.json(
        { error: `Proposal cannot be declined (status: ${proposal.status})` },
        { status: 409 }
      );
    }

    const { error: updateErr } = await admin
      .from("proposals")
      .update({
        status: "declined",
        declined_at: new Date().toISOString(),
      })
      .eq("view_token", token);

    if (updateErr) {
      console.error("[proposal/view/decline] proposal update failed", updateErr.message);
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const clientName = (proposal.client as { name?: string } | null)?.name ?? "your client";

    await createNotification(admin, {
      userId: proposal.user_id,
      type: "proposal_declined",
      title: "Proposal declined",
      message: `"${proposal.title}" was declined by ${clientName}.`,
      resourceType: "proposal",
      resourceId: proposal.id,
    });

    return NextResponse.json({ declined: true });
  } catch (err) {
    console.error("[proposal/view/decline] unhandled error", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
