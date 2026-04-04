import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canCreateProposal } from "@/lib/tier-limits";
import type { SubscriptionTier } from "@/types";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    let query = supabase
      .from("proposals")
      .select("*, client:clients(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data ?? []);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check tier
    const { data: tierData } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((tierData?.subscription_tier) ?? "free") as SubscriptionTier;

    if (!canCreateProposal(tier)) {
      return NextResponse.json(
        { error: "Proposals require a Pro plan." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const allowed = [
      "client_id",
      "project_id",
      "template_id",
      "title",
      "intro",
      "scope",
      "milestones",
      "pricing_breakdown",
      "case_study_refs",
      "timeline_weeks",
      "status",
      "expires_at",
    ];

    const payload: Record<string, unknown> = { user_id: user.id };
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    const { data, error } = await supabase
      .from("proposals")
      .insert(payload)
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
