import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string; id: string }> }
) {
  try {
    const { token, id } = await params;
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
      .select("id, project_id, status")
      .eq("id", id)
      .eq("project_id", project.id)
      .single();

    if (msError || !milestone) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    const { data, error } = await admin
      .from("milestones")
      .update({ status: "approved" })
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
