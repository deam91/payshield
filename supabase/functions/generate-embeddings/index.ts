import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json() as {
      type: "profile" | "case_study" | "project";
      id: string;
      user_id: string;
      text: string;
    };

    const { type, id, user_id, text } = body;

    if (!type || !id || !user_id || !text) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: type, id, user_id, text" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const openRouterKey = Deno.env.get("OPENROUTER_API_KEY");
    if (!openRouterKey) {
      return new Response(
        JSON.stringify({ error: "OPENROUTER_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate embedding via OpenRouter
    const embeddingRes = await fetch("https://openrouter.ai/api/v1/embeddings", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openRouterKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": Deno.env.get("NEXT_PUBLIC_APP_URL") ?? "https://payshield.app",
        "X-Title": "PayShield",
      },
      body: JSON.stringify({
        model: "openai/text-embedding-3-small",
        input: text,
      }),
    });

    if (!embeddingRes.ok) {
      const err = await embeddingRes.text();
      return new Response(
        JSON.stringify({ error: `Embedding API error: ${err}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const embeddingData = await embeddingRes.json();
    const embedding: number[] = embeddingData.data[0].embedding;

    // Build Supabase admin client
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const now = new Date().toISOString();

    if (type === "profile") {
      const { error } = await supabase
        .from("profile_embeddings")
        .upsert({
          user_id,
          specialty_embedding: JSON.stringify(embedding),
          embedding_updated_at: now,
        });

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else if (type === "case_study") {
      const { error } = await supabase
        .from("case_studies")
        .update({
          outcome_embedding: JSON.stringify(embedding),
          embedding_updated_at: now,
        })
        .eq("id", id)
        .eq("user_id", user_id);

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else if (type === "project") {
      const { error } = await supabase
        .from("projects")
        .update({
          problem_embedding: JSON.stringify(embedding),
          embedding_updated_at: now,
        })
        .eq("id", id)
        .eq("user_id", user_id);

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      return new Response(
        JSON.stringify({ error: `Unknown type: ${type}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
