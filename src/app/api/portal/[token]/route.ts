import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const admin = createAdminClient();

    const { data: project, error: projectError } = await admin
      .from("projects")
      .select("*, client:clients(*)")
      .eq("portal_token", token)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Portal not found" }, { status: 404 });
    }

    if (!project.portal_enabled) {
      return NextResponse.json({ error: "Portal is disabled" }, { status: 403 });
    }

    const { data: milestones, error: msError } = await admin
      .from("milestones")
      .select("*")
      .eq("project_id", project.id)
      .order("display_order");

    if (msError) return NextResponse.json({ error: msError.message }, { status: 500 });

    // Fetch freelancer public details (name, business_name, logo_url)
    const { data: freelancer } = await admin
      .from("profiles")
      .select("display_name, business_name, logo_url")
      .eq("id", project.user_id)
      .single();

    return NextResponse.json({
      project,
      milestones: milestones ?? [],
      freelancer_details: freelancer ?? null,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Internal server error" }, { status: 500 });
  }
}
