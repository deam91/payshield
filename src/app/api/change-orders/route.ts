import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canCreateChangeOrder } from "@/lib/tier-limits";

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
      .from("change_orders")
      .select("*")
      .eq("project_id", projectId)
      .eq("user_id", user.id)
      .order("created_at");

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

    const { project_id, milestone_id } = body;
    if (!project_id || !milestone_id) {
      return NextResponse.json({ error: "project_id and milestone_id are required" }, { status: 400 });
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

    // Count existing change orders for this project
    const { count } = await supabase
      .from("change_orders")
      .select("id", { count: "exact", head: true })
      .eq("project_id", project_id)
      .eq("user_id", user.id);

    if (!canCreateChangeOrder(tier as "free" | "pro", count ?? 0)) {
      return NextResponse.json(
        { error: "Change order limit reached for your plan", code: "TIER_LIMIT" },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from("change_orders")
      .insert({
        user_id: user.id,
        project_id,
        milestone_id,
        description: body.description ?? "",
        additional_amount: body.additional_amount ?? 0,
        timeline_impact_days: body.timeline_impact_days ?? 0,
        status: "draft",
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
