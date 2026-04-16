import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureServer } from "@/lib/posthog-server";

const VALID_REASONS = new Set([
  "too_expensive",
  "not_using_enough",
  "missing_feature",
  "switching_competitor",
  "technical_issues",
  "temporary",
  "business_closed",
  "other",
]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    reason?: unknown;
    comment?: unknown;
  };
  const reason = typeof body.reason === "string" ? body.reason : "";
  const comment = typeof body.comment === "string" ? body.comment.slice(0, 2000) : null;

  if (!VALID_REASONS.has(reason)) {
    return NextResponse.json({ error: "Invalid reason" }, { status: 400 });
  }

  await captureServer("cancel_intent_captured", user.id, {
    reason,
    comment,
    captured_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}
