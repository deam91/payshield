import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { triggerEmbedding } from "@/lib/embeddings";
import { canCreateCaseStudy } from "@/lib/tier-limits";
import type { Profile } from "@/types";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabase
      .from("case_studies")
      .select("*")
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

    // Tier check
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();
    const tier = ((profile as Profile | null)?.subscription_tier ?? "free") as "free" | "pro";

    const { count } = await supabase
      .from("case_studies")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (!canCreateCaseStudy(tier, count ?? 0)) {
      return NextResponse.json(
        { error: "upgrade_required", feature: "case_studies" },
        { status: 403 }
      );
    }

    const allowed = ["title", "problem", "solution", "result_metric", "client_industry", "testimonial_quote", "is_public", "display_order"];
    const payload: Record<string, unknown> = { user_id: user.id };
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    const { data, error } = await supabase
      .from("case_studies")
      .insert(payload)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    triggerEmbedding({
      type: "case_study",
      id: data.id as string,
      user_id: user.id,
      text: `${body.title ?? ""} ${body.problem ?? ""} ${body.solution ?? ""}`.trim(),
    });

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
