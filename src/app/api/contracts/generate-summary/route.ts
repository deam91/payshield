import { checkAiRateLimit } from "@/lib/ai/rate-limiter";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { canUseAiSummary } from "@/lib/tier-limits";
import type { SubscriptionTier } from "@/types";
import { NextResponse } from "next/server";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const AI_MODELS = ["google/gemma-4-31b-it:free", "google/gemini-2.5-pro"];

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
    const { data: sub } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((sub as { subscription_tier: string } | null)?.subscription_tier ?? "free") as SubscriptionTier;

    if (!canUseAiSummary(tier)) {
      return NextResponse.json(
        { error: "upgrade_required", feature: "ai_summary" },
        { status: 403 }
      );
    }

    const rateCheck = await checkAiRateLimit(supabase, user.id, tier);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "rate_limited", message: `Rate limit exceeded. Try again in ${rateCheck.retryAfterSeconds}s` },
        { status: 429, headers: { "Retry-After": String(rateCheck.retryAfterSeconds ?? 60) } }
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

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI summary is not configured" },
        { status: 503 }
      );
    }

    // Call OpenRouter API with model fallback
    let summary = "";

    for (const model of AI_MODELS) {
      const aiResponse = await fetch(OPENROUTER_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app",
          "X-Title": "PayShield",
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: "You are a contract summarizer. Start directly with the content — never begin with filler like \"Sure!\", \"Here is the summary:\", \"Of course!\", or any greeting. Just write the summary.",
            },
            {
              role: "user",
              content: `Summarize the following contract in plain language a non-lawyer can understand. Focus on: what each party is committing to, payment terms, what happens if things go wrong, and any key protections. Be concise.\n\n---\n\n${contract.content_md}`,
            },
          ],
        }),
      });

      if (!aiResponse.ok) {
        console.error(`OpenRouter API error (${model}):`, await aiResponse.text());
        continue;
      }

      const aiData = await aiResponse.json();
      summary = aiData?.choices?.[0]?.message?.content ?? "";
      if (summary) break;
    }

    if (!summary) {
      return NextResponse.json(
        { error: "AI generation failed. Please try again." },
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
