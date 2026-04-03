import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUseAiSummary } from "@/lib/tier-limits";
import type { Profile } from "@/types";

const CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";
const CLAUDE_MODEL = "claude-3-5-haiku-20241022";

export async function POST(request: Request) {
  try {
    const { contract_id } = await request.json();

    if (!contract_id) {
      return NextResponse.json(
        { error: "contract_id is required" },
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

    // Check tier
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();

    const tier = (profile as Profile | null)?.subscription_tier ?? "free";

    if (!canUseAiSummary(tier)) {
      return NextResponse.json(
        { error: "upgrade_required", feature: "ai_summary" },
        { status: 403 }
      );
    }

    // Fetch contract content
    const { data: contract } = await supabase
      .from("contracts")
      .select("content_md, title")
      .eq("id", contract_id)
      .eq("user_id", user.id)
      .single();

    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI summary is not configured" },
        { status: 503 }
      );
    }

    // Call Claude API
    const claudeResponse = await fetch(CLAUDE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `Summarize the following contract in plain language a non-lawyer can understand. Focus on: what each party is committing to, payment terms, what happens if things go wrong, and any key protections. Be concise. Format as bullet points.\n\n---\n\n${contract.content_md}`,
          },
        ],
      }),
    });

    if (!claudeResponse.ok) {
      const errText = await claudeResponse.text();
      console.error("Claude API error:", errText);
      return NextResponse.json(
        { error: "AI generation failed. Please try again." },
        { status: 502 }
      );
    }

    const claudeData = await claudeResponse.json();
    const summary: string =
      claudeData?.content?.[0]?.text ?? "";

    if (!summary) {
      return NextResponse.json(
        { error: "Empty response from AI. Please try again." },
        { status: 502 }
      );
    }

    // Upsert to contract_details
    const admin = createAdminClient();
    await admin
      .from("contract_details")
      .upsert(
        {
          contract_id,
          user_id: user.id,
          plain_language_summary: summary,
        },
        { onConflict: "contract_id" }
      );

    return NextResponse.json({ summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
