import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

    const allowed = ["description", "additional_amount", "timeline_impact_days", "status"];
    const payload: Record<string, unknown> = {};
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    // Set timestamps when status transitions
    if (body.status === "sent") payload.sent_at = new Date().toISOString();
    if (body.status === "approved") payload.approved_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("change_orders")
      .update(payload)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
