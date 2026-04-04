import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/resend";
import type { Proposal, Profile } from "@/types";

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

    const [proposalRes, profileRes] = await Promise.all([
      supabase
        .from("proposals")
        .select("*, client:clients(*)")
        .eq("id", proposal_id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("profiles")
        .select("business_name, display_name")
        .eq("id", user.id)
        .single(),
    ]);

    if (!proposalRes.data) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 }
      );
    }

    const proposal = proposalRes.data as Proposal;
    const profile = profileRes.data as Pick<
      Profile,
      "business_name" | "display_name"
    > | null;

    if (!proposal.client?.email) {
      return NextResponse.json(
        { error: "Proposal has no client email" },
        { status: 400 }
      );
    }

    const businessName =
      profile?.business_name ?? profile?.display_name ?? "Your Freelancer";
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.payshield.app";
    const proposalLink = `${appUrl}/proposals/view/${proposal.view_token}`;

    await sendEmail({
      to: proposal.client.email,
      subject: `Proposal from ${businessName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a1a1a;">Proposal from ${businessName}</h2>
          <p>Hi ${proposal.client.name},</p>
          <p>You've received a new proposal: <strong>${proposal.title}</strong></p>
          <p>
            <a href="${proposalLink}" style="color: #6366f1;">View Proposal</a>
          </p>
          <p>If you have any questions, feel free to reply to this email.</p>
          <br/>
          <p>Best regards,<br/>${businessName}</p>
        </div>
      `,
    });

    const { error } = await supabase
      .from("proposals")
      .update({
        status: "sent",
        sent_at: new Date().toISOString(),
      })
      .eq("id", proposal_id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
