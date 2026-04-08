import { generateProposalPdf } from "@/lib/pdf/proposal-pdf";
import { storePdf } from "@/lib/pdf/storage";
import { createClient } from "@/lib/supabase/server";
import { canCreateProposal } from "@/lib/tier-limits";
import type { Profile, Proposal, SubscriptionTier } from "@/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { proposalId } = await request.json();

    if (!proposalId) {
      return NextResponse.json(
        { error: "proposalId is required" },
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

    // Tier gate - proposals are Pro-only
    const { data: sub } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((sub as { subscription_tier: SubscriptionTier } | null)?.subscription_tier ??
      "free") as SubscriptionTier;

    if (!canCreateProposal(tier)) {
      return NextResponse.json(
        { error: "upgrade_required", feature: "proposals" },
        { status: 403 }
      );
    }

    const [proposalRes, profileRes] = await Promise.all([
      supabase
        .from("proposals")
        .select("*, client:clients(*)")
        .eq("id", proposalId)
        .eq("user_id", user.id)
        .single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
    ]);

    if (!proposalRes.data) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }
    if (!profileRes.data) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const proposal = proposalRes.data as Proposal;
    const profile = profileRes.data as Profile;

    const pdfBuffer = generateProposalPdf(proposal, profile);

    const pdfUrl = await storePdf(
      supabase,
      user.id,
      "proposals",
      proposalId,
      pdfBuffer
    );

    await supabase
      .from("proposals")
      .update({ pdf_url: pdfUrl })
      .eq("id", proposalId)
      .eq("user_id", user.id);

    return NextResponse.json({ success: true, pdf_url: pdfUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
