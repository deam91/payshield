import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { slug } = body as { slug?: string };

    if (!slug || typeof slug !== "string") {
      return NextResponse.json({ error: "slug is required" }, { status: 400 });
    }

    const normalized = slug.toLowerCase().trim();

    if (!SLUG_REGEX.test(normalized)) {
      return NextResponse.json(
        {
          error:
            "Slug must be 3–30 characters, lowercase alphanumeric and hyphens only, and cannot start or end with a hyphen.",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check uniqueness (exclude current user)
    const { data: existing } = await supabase
      .from("profile_details")
      .select("user_id")
      .eq("profile_url_slug", normalized)
      .neq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "This slug is already taken. Please choose another." },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("profile_details")
      .upsert({ user_id: user.id, profile_url_slug: normalized }, { onConflict: "user_id" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, slug: normalized });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
