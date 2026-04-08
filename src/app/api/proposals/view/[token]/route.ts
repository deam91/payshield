import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// Public endpoint - no auth required. Token acts as the credential.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const admin = createAdminClient();

    const { data: proposal, error } = await admin
      .from("proposals")
      .select("*, client:clients(id, name, email, company)")
      .eq("view_token", token)
      .single();

    if (error || !proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    if (!["sent", "viewed", "accepted", "declined"].includes(proposal.status)) {
      return NextResponse.json({ error: "This proposal is not available" }, { status: 403 });
    }

    // Mark as viewed (first open only)
    if (proposal.status === "sent") {
      await admin
        .from("proposals")
        .update({ status: "viewed", viewed_at: new Date().toISOString() })
        .eq("id", proposal.id);
      proposal.status = "viewed";
      proposal.viewed_at = new Date().toISOString();
    }

    // Fetch freelancer public details
    const { data: freelancer } = await admin
      .from("profiles")
      .select("display_name, business_name, logo_url")
      .eq("id", proposal.user_id)
      .single();

    // Fetch attached public case studies
    let caseStudies: unknown[] = [];
    if (proposal.case_study_refs?.length) {
      const { data: cs } = await admin
        .from("case_studies")
        .select("id, title, problem, solution, result_metric, client_industry, testimonial_quote")
        .in("id", proposal.case_study_refs)
        .eq("is_public", true);
      caseStudies = cs ?? [];
    }

    // Strip internal fields before returning to client
    const { user_id, client_id, project_id, template_id, pdf_url, ...publicProposal } = proposal;
    void user_id; void client_id; void project_id; void template_id; void pdf_url;

    return NextResponse.json({
      proposal: publicProposal,
      freelancer_details: freelancer ?? null,
      case_studies: caseStudies,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
