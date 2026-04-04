import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canCreateMilestone } from "@/lib/tier-limits";

export async function GET(request: NextRequest) {
  try {
    const projectId = request.nextUrl.searchParams.get("project_id");

    if (!projectId) {
      return NextResponse.json({ error: "project_id is required" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabase
      .from("milestones")
      .select("*")
      .eq("project_id", projectId)
      .eq("user_id", user.id)
      .order("display_order");

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? []);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { project_id } = body;
    if (!project_id) {
      return NextResponse.json({ error: "project_id is required" }, { status: 400 });
    }

    // Verify project ownership
    const { data: ownedProject } = await supabase
      .from("projects")
      .select("id")
      .eq("id", project_id)
      .eq("user_id", user.id)
      .single();

    if (!ownedProject) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Get user profile for tier
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier, subscription_details(subscription_tier)")
      .eq("id", user.id)
      .single();

    const tier = (profile as Record<string, unknown>)?.subscription_tier as string
      ?? ((profile as Record<string, unknown>)?.subscription_details as Record<string, unknown>)?.subscription_tier as string
      ?? "free";

    // Count existing milestones for this project
    const { count } = await supabase
      .from("milestones")
      .select("id", { count: "exact", head: true })
      .eq("project_id", project_id)
      .eq("user_id", user.id);

    if (!canCreateMilestone(tier as "free" | "pro", count ?? 0)) {
      return NextResponse.json(
        { error: "Milestone limit reached for your plan", code: "TIER_LIMIT" },
        { status: 403 }
      );
    }

    const allowed = [
      "project_id", "contract_id", "title", "description", "deliverable_description",
      "due_date", "amount", "status", "revision_limit", "display_order",
    ];
    const payload: Record<string, unknown> = { user_id: user.id, status: "not_started" };
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    const { data, error } = await supabase
      .from("milestones")
      .insert(payload)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
