import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { triggerEmbedding } from "@/lib/embeddings";

const ALLOWED_FIELDS = [
  "bio",
  "timezone",
  "languages",
  "availability_status",
  "available_until",
  "rate_min",
  "rate_max",
  "show_rate",
] as const;

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const payload: Record<string, unknown> = { user_id: user.id };
    for (const field of ALLOWED_FIELDS) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    const { data, error } = await supabase
      .from("profile_details")
      .upsert(payload, { onConflict: "user_id" })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // If bio changed, regenerate profile embedding with updated bio + existing tags
    if (body.bio !== undefined) {
      const { data: tags } = await supabase
        .from("specialty_stack")
        .select("tag")
        .eq("user_id", user.id);
      const tagsText = (tags ?? []).map((t) => t.tag).join(" ");
      const bio = (body.bio as string) ?? "";
      const text = [bio, tagsText].filter(Boolean).join(" ").trim();
      if (text) {
        triggerEmbedding({ type: "profile", id: user.id, user_id: user.id, text });
      }
    }

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
