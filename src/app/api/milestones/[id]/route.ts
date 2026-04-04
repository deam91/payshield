import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { MilestoneDeliverableFile, MilestoneRevisionRequest } from "@/types";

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

    // Verify ownership
    const { data: existing, error: fetchError } = await supabase
      .from("milestones")
      .select("id, user_id, deliverable_files, revision_count, revision_requests")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const allowed = [
      "title", "description", "deliverable_description", "due_date",
      "amount", "status", "revision_limit", "display_order",
    ];
    const payload: Record<string, unknown> = {};
    for (const field of allowed) {
      if (body[field] !== undefined) payload[field] = body[field];
    }

    // Append a deliverable file
    if (body.append_deliverable_file) {
      const file = body.append_deliverable_file as MilestoneDeliverableFile;
      const existing_files = (existing.deliverable_files as MilestoneDeliverableFile[]) ?? [];
      payload.deliverable_files = [...existing_files, file];
    }

    // Append a revision request (for portal use via PATCH from freelancer side)
    if (body.append_revision_request) {
      const rev = body.append_revision_request as MilestoneRevisionRequest;
      const existing_revs = (existing.revision_requests as MilestoneRevisionRequest[]) ?? [];
      payload.revision_requests = [...existing_revs, rev];
      payload.revision_count = (existing.revision_count ?? 0) + 1;
      payload.status = "revision_requested";
    }

    const { data, error } = await supabase
      .from("milestones")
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
      .from("milestones")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return new Response(null, { status: 204 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
