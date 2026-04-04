import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { triggerEmbedding } from "@/lib/embeddings";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { error } = await supabase
      .from("specialty_stack")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Rebuild profile embedding from remaining tags (fire-and-forget)
    const { data: remainingTags } = await supabase
      .from("specialty_stack")
      .select("tag")
      .eq("user_id", user.id);
    const tagsText = (remainingTags ?? []).map((t) => t.tag).join(" ");
    if (tagsText) {
      triggerEmbedding({ type: "profile", id: user.id, user_id: user.id, text: tagsText });
    }

    return new Response(null, { status: 204 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
