import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { Profile } from "@/types";

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("Authorization");
  if (!header) return null;
  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) return null;
  return parts[1];
}

export function createMcpSupabaseClient(accessToken: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      auth: { persistSession: false },
    }
  );
}

export async function authenticateRequest(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return {
      error: NextResponse.json(
        { error: "token_expired", message: "Missing Authorization header" },
        { status: 401 }
      ),
    };
  }

  const supabase = createMcpSupabaseClient(token);
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json(
        { error: "token_expired", message: "Invalid or expired token. Re-authenticate." },
        { status: 401 }
      ),
    };
  }

  const { data: profileRow, error: profileError } = await supabase
    .from("profiles")
    .select("*, subscription_details(*), signing_credentials(*)")
    .eq("id", user.id)
    .single();

  if (profileError || !profileRow) {
    return {
      error: NextResponse.json(
        { error: "not_found", message: "User profile not found" },
        { status: 403 }
      ),
    };
  }

  const { subscription_details, signing_credentials, ...rest } = profileRow as Record<string, unknown>;
  const profile = {
    ...rest,
    ...((subscription_details as Record<string, unknown>) ?? {}),
    ...((signing_credentials as Record<string, unknown>) ?? {}),
  } as unknown as Profile;

  return { supabase, user, profile };
}
