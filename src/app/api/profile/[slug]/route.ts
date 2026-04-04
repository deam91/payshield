import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createAdminClient();

    // Fetch profile_details by slug
    const { data: details, error: detailsError } = await supabase
      .from("profile_details")
      .select("user_id, bio, timezone, languages, availability_status, available_until, rate_min, rate_max, show_rate, profile_url_slug")
      .eq("profile_url_slug", slug)
      .single();

    if (detailsError || !details) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Fetch core profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, display_name, business_name, logo_url")
      .eq("id", details.user_id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Fetch specialty_stack
    const { data: specialtyStack } = await supabase
      .from("specialty_stack")
      .select("id, tag, category, display_order")
      .eq("user_id", details.user_id)
      .order("display_order");

    // Fetch public case studies only
    const { data: caseStudies } = await supabase
      .from("case_studies")
      .select("id, title, problem, solution, result_metric, client_industry, is_client_verified, testimonial_quote, display_order")
      .eq("user_id", details.user_id)
      .eq("is_public", true)
      .order("display_order");

    return NextResponse.json({
      profile,
      details,
      specialty_stack: specialtyStack ?? [],
      case_studies: caseStudies ?? [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
