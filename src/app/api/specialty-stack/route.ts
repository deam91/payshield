import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { triggerEmbedding } from "@/lib/embeddings";
import { canAddSpecialtyTag } from "@/lib/tier-limits";
import type { Profile } from "@/types";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabase
      .from("specialty_stack")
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

    const { tag, category, display_order } = body as {
      tag?: string;
      category?: string;
      display_order?: number;
    };

    if (!tag || typeof tag !== "string" || !tag.trim()) {
      return NextResponse.json({ error: "tag is required" }, { status: 400 });
    }
    if (!category || !["tech", "industry", "service-type"].includes(category)) {
      return NextResponse.json({ error: "category must be one of: tech, industry, service-type" }, { status: 400 });
    }

    // Tier check
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();
    const tier = ((profile as Profile | null)?.subscription_tier ?? "free") as "free" | "pro";

    const { count } = await supabase
      .from("specialty_stack")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (!canAddSpecialtyTag(tier, count ?? 0)) {
      return NextResponse.json(
        { error: "upgrade_required", feature: "specialty_tags" },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from("specialty_stack")
      .insert({
        user_id: user.id,
        tag: tag.trim(),
        category,
        display_order: display_order ?? 0,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Rebuild profile embedding from all tags (fire-and-forget)
    const { data: allTags } = await supabase
      .from("specialty_stack")
      .select("tag")
      .eq("user_id", user.id);
    const tagsText = (allTags ?? []).map((t) => t.tag).join(" ");
    if (tagsText) {
      triggerEmbedding({ type: "profile", id: user.id, user_id: user.id, text: tagsText });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
