import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MilestoneRevisionRequest } from "@/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string; id: string }> }
) {
  try {
    const { token, id } = await params;
    const body = await request.json();
    const { feedback_text } = body;

    if (!feedback_text?.trim()) {
      return NextResponse.json({ error: "feedback_text is required" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Validate portal token
    const { data: project, error: projectError } = await admin
      .from("projects")
      .select("id, portal_enabled")
      .eq("portal_token", token)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Portal not found" }, { status: 404 });
    }

    if (!project.portal_enabled) {
      return NextResponse.json({ error: "Portal is disabled" }, { status: 403 });
    }

    // Verify milestone belongs to this project
    const { data: milestone, error: msError } = await admin
      .from("milestones")
      .select("id, project_id, revision_count, revision_requests, revision_limit")
      .eq("id", id)
      .eq("project_id", project.id)
      .single();

    if (msError || !milestone) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    if (
      milestone.revision_limit !== null &&
      milestone.revision_limit !== undefined &&
      (milestone.revision_count ?? 0) >= milestone.revision_limit
    ) {
      return NextResponse.json({ error: "Revision limit reached" }, { status: 403 });
    }

    const existingRevs = (milestone.revision_requests as MilestoneRevisionRequest[]) ?? [];
    const newRevision: MilestoneRevisionRequest = {
      feedback_text: feedback_text.trim(),
      requested_at: new Date().toISOString(),
    };

    const { data, error } = await admin
      .from("milestones")
      .update({
        status: "revision_requested",
        revision_count: (milestone.revision_count ?? 0) + 1,
        revision_requests: [...existingRevs, newRevision],
      })
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
