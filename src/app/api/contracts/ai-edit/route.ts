import { checkAiRateLimit } from "@/lib/ai/rate-limiter";
import { createClient } from "@/lib/supabase/server";
import { canUseAiSummary } from "@/lib/tier-limits";
import type { SubscriptionTier } from "@/types";
import { NextResponse } from "next/server";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const AI_MODELS = [
  "google/gemma-4-31b-it:free",
  "google/gemini-2.5-pro",
] as const;

export async function POST(request: Request) {
  try {
    const { contract_html, prompt, selected_text, history } =
      await request.json();

    if (!contract_html || !prompt) {
      return NextResponse.json(
        { error: "contract_html and prompt are required" },
        { status: 400 }
      );
    }

    if (typeof contract_html !== "string" || contract_html.length > 50_000) {
      return NextResponse.json(
        { error: "Contract content is too large" },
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

    const tier = (
      (sub as { subscription_tier: string } | null)?.subscription_tier ?? "free"
    ) as SubscriptionTier;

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

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI editing is not configured" },
        { status: 503 }
      );
    }

    // Build system prompt based on whether a specific selection is provided
    const systemPrompt = selected_text
      ? `You are a contract editing assistant for freelancers. The user has selected a specific portion of text and wants you to modify it.
Return ONLY the replacement text for the selected portion — nothing else, no explanation, no preamble, no markdown fences.
Keep the legal language professional but clear. Do not change anything the user did not ask about.
Respond in JSON format: { "suggestion": "<replacement text>", "description": "<brief description of what changed and why>" }`
      : `You are a contract editing assistant for freelancers.

If the user is asking a question about the contract (e.g. "what does this clause mean?", "is this enforceable?", "what's the payment term?"), answer directly in plain text. Do NOT wrap your answer in JSON. Do NOT include a "suggestion" field. Just answer the question.

If the user is requesting an edit or change to the contract, return the FULL updated contract HTML with your changes applied. Do not change anything the user did not ask about — only modify the relevant sections. Keep the legal language professional but clear.
For edits, respond in JSON format: { "suggestion": "<full updated contract HTML>", "description": "<brief description of what changed and why>" }

Never start with filler like "Sure!", "Of course!", or "Here's...". Start directly with the content.`;

    // Build message history
    const priorMessages = (Array.isArray(history) ? history : [])
      .slice(-10)
      .filter(
        (m: unknown): m is { role: "user" | "assistant"; content: string } =>
          typeof m === "object" &&
          m !== null &&
          ("role" in m) &&
          (m.role === "user" || m.role === "assistant") &&
          ("content" in m) &&
          typeof m.content === "string",
      )
      .map(({ role, content }: { role: "user" | "assistant"; content: string }) => ({ role, content }));

    // Build the current user message
    const userMessageParts: string[] = [];
    userMessageParts.push(`Contract content:\n\`\`\`html\n${contract_html}\n\`\`\``);
    if (selected_text) {
      userMessageParts.push(`Selected text to modify:\n\`\`\`\n${selected_text}\n\`\`\``);
    }
    userMessageParts.push(`Request: ${prompt}`);
    const userMessage = userMessageParts.join("\n\n");

    const messages = [
      { role: "system", content: systemPrompt },
      ...priorMessages,
      { role: "user", content: userMessage },
    ];

    let rawContent = "";

    for (const model of AI_MODELS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5_000);

      let aiResponse: Response;
      try {
        aiResponse = await fetch(OPENROUTER_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "HTTP-Referer":
              process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app",
            "X-Title": "PayShield",
          },
          body: JSON.stringify({ model, messages }),
          signal: controller.signal,
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return NextResponse.json(
            { error: "AI request timed out. Please try again." },
            { status: 504 }
          );
        }
        throw err;
      } finally {
        clearTimeout(timeoutId);
      }

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        console.error(`OpenRouter API error (${model}):`, errText);
        // Try next model
        continue;
      }

      const aiData = await aiResponse.json();
      rawContent = aiData?.choices?.[0]?.message?.content ?? "";
      if (rawContent) break;
    }

    if (!rawContent) {
      return NextResponse.json(
        { error: "AI generation failed. Please try again." },
        { status: 502 }
      );
    }

    // Parse JSON from response — handle optional markdown code fences
    let suggestion: string | undefined;
    let description: string = "";

    try {
      const jsonMatch =
        rawContent.match(/```(?:json)?\s*([\s\S]*?)```/) ??
        rawContent.match(/(\{[\s\S]*\})/);
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : rawContent.trim();
      const parsed = JSON.parse(jsonStr);
      suggestion = parsed.suggestion ?? undefined;
      description = parsed.description ?? "";
    } catch {
      // No JSON found — treat as a plain text answer (question response)
      description = rawContent;
    }

    return NextResponse.json({ suggestion, description });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
