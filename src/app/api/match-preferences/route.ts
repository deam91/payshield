import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { MatchPreferences } from "@/types";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabase
      .from("match_preferences")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error && error.code !== "PGRST116") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Return defaults if no row found
    const prefs: MatchPreferences = data ?? {
      user_id: user.id,
      pref_industries: [],
      pref_min_budget: null,
      pref_project_sizes: [],
      pref_timezones: [],
    };

    return NextResponse.json(prefs);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const allowed: Array<keyof Omit<MatchPreferences, "user_id">> = [
      "pref_industries",
      "pref_min_budget",
      "pref_project_sizes",
      "pref_timezones",
    ];

    const payload: Partial<MatchPreferences> & { user_id: string } = { user_id: user.id };
    for (const field of allowed) {
      if (body[field] !== undefined) {
        (payload as Record<string, unknown>)[field] = body[field];
      }
    }

    const { data, error } = await supabase
      .from("match_preferences")
      .upsert(payload)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
