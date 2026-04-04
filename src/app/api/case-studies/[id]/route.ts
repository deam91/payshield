import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { triggerEmbedding } from "@/lib/embeddings";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const allowed = ["title", "problem", "solution", "result_metric", "client_industry", "testimonial_quote", "is_public", "display_order"];
    const payload: Record<string, unknown> = {};
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    const { data, error } = await supabase
      .from("case_studies")
      .update(payload)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Regenerate outcome embedding if content fields changed
    const contentFields = ["title", "problem", "solution"];
    const contentChanged = contentFields.some((f) => body[f] !== undefined);
    if (contentChanged) {
      triggerEmbedding({
        type: "case_study",
        id: data.id as string,
        user_id: user.id,
        text: `${(data.title as string) ?? ""} ${(data.problem as string) ?? ""} ${(data.solution as string) ?? ""}`.trim(),
      });
    }

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { error } = await supabase
      .from("case_studies")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return new Response(null, { status: 204 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
