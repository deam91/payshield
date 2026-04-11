import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/types";
import { NextResponse } from "next/server";

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0) return 0;
  return dot / denom;
}

async function generateEmbedding(text: string): Promise<number[]> {
  const res = await fetch("https://openrouter.ai/api/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app",
      "X-Title": "PayShield",
    },
    body: JSON.stringify({
      model: "openai/text-embedding-3-small",
      input: text,
    }),
  });
  const data = await res.json();
  return data.data[0].embedding as number[];
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { project_id } = body as { project_id?: string };

    if (!project_id) {
      return NextResponse.json({ error: "project_id is required" }, { status: 400 });
    }

    // Fetch project and verify ownership
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, name, description, budget, problem_embedding, user_id")
      .eq("id", project_id)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found or access denied" }, { status: 404 });
    }

    const adminClient = createAdminClient();

    // Generate embedding inline if missing
    let problemEmbedding: number[];
    if (!project.problem_embedding) {
      const embeddingText = `${project.name ?? ""} ${project.description ?? ""}`.trim();
      problemEmbedding = await generateEmbedding(embeddingText);

      // Store it back (fire-and-forget style update)
      adminClient
        .from("projects")
        .update({
          problem_embedding: JSON.stringify(problemEmbedding),
          embedding_updated_at: new Date().toISOString(),
        })
        .eq("id", project_id)
        .then(() => {});
    } else {
      problemEmbedding = project.problem_embedding as unknown as number[];
    }

    // Fetch all freelancers with embeddings (admin bypasses RLS)
    const { data: candidates, error: candidatesError } = await adminClient
      .from("profile_embeddings")
      .select("user_id, specialty_embedding")
      .not("specialty_embedding", "is", null);

    if (candidatesError) {
      return NextResponse.json({ error: candidatesError.message }, { status: 500 });
    }

    if (!candidates || candidates.length === 0) {
      return NextResponse.json({ matches: [] });
    }

    // Fetch availability and match preferences for all candidates
    const candidateIds = candidates.map((c) => c.user_id as string);

    const [availabilityRes, prefsRes] = await Promise.all([
      adminClient
        .from("profile_details")
        .select("user_id, availability_status")
        .in("user_id", candidateIds),
      adminClient
        .from("match_preferences")
        .select("user_id, pref_min_budget")
        .in("user_id", candidateIds),
    ]);

    const availabilityMap = new Map(
      (availabilityRes.data ?? []).map((r) => [r.user_id as string, r.availability_status as string])
    );
    const prefsMap = new Map(
      (prefsRes.data ?? []).map((r) => [r.user_id as string, r.pref_min_budget as number | null])
    );

    const projectBudget = (project as Record<string, unknown>).budget as number | null | undefined;

    // Filter: only available freelancers whose budget prefs are met
    const eligibleCandidates = candidates.filter((c) => {
      const uid = c.user_id as string;
      const availability = availabilityMap.get(uid);
      if (availability && availability !== "open") return false;
      const minBudget = prefsMap.get(uid);
      if (minBudget !== null && minBudget !== undefined && projectBudget !== null && projectBudget !== undefined) {
        if (projectBudget < minBudget) return false;
      }
      return true;
    });

    // Compute cosine similarity JS-side and pick top 10
    const scored = eligibleCandidates
      .map((c) => {
        const embedding = c.specialty_embedding as unknown as number[];
        const similarity = cosineSimilarity(problemEmbedding, embedding);
        return { user_id: c.user_id as string, similarity };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 10);

    // Fetch full profiles for top candidates
    const topIds = scored.map((s) => s.user_id);

    const [profilesRes, caseStudiesRes] = await Promise.all([
      adminClient
        .from("profiles")
        .select("id, display_name, business_name")
        .in("id", topIds),
      adminClient
        .from("case_studies")
        .select("id, user_id, title, result_metric")
        .in("user_id", topIds)
        .eq("is_public", true),
    ]);

    const specialtyRes = await adminClient
      .from("specialty_stack")
      .select("user_id, tag")
      .in("user_id", topIds);

    const profilesMap = new Map(
      (profilesRes.data ?? []).map((p) => [p.id as string, p])
    );
    const specialtyMap = new Map<string, string[]>();
    for (const s of specialtyRes.data ?? []) {
      const uid = s.user_id as string;
      if (!specialtyMap.has(uid)) specialtyMap.set(uid, []);
      specialtyMap.get(uid)!.push(s.tag as string);
    }
    const caseStudyMap = new Map<string, Array<{ id: string; title: string; result_metric: string | null }>>();
    for (const cs of caseStudiesRes.data ?? []) {
      const uid = cs.user_id as string;
      if (!caseStudyMap.has(uid)) caseStudyMap.set(uid, []);
      caseStudyMap.get(uid)!.push({
        id: cs.id as string,
        title: cs.title as string,
        result_metric: cs.result_metric as string | null,
      });
    }

    // Score each candidate with AI
    const matchInserts: Array<{
      project_id: string;
      freelancer_id: string;
      vector_similarity: number;
      match_score: number;
      match_reasons: string[];
      matched_case_study_ids: string[];
      status: string;
    }> = [];

    await Promise.all(
      scored.map(async ({ user_id: freelancerId, similarity }) => {
        const profile = profilesMap.get(freelancerId);
        if (!profile) return;

        const tags = specialtyMap.get(freelancerId) ?? [];
        const caseStudies = caseStudyMap.get(freelancerId) ?? [];

        const caseStudyLines = caseStudies
          .map((cs) => `- ${cs.title}${cs.result_metric ? ` (${cs.result_metric})` : ""}`)
          .join("\n");

        const prompt = `You are a freelancer-project matching engine.

Project: ${project.name ?? "Untitled"}
Description: ${project.description ?? "No description provided"}

Freelancer: ${profile.display_name ?? profile.business_name ?? "Unknown"}
Specialty tags: ${tags.join(", ") || "None listed"}
Case studies:
${caseStudyLines || "No case studies available"}

Rate this match from 0-100 and give 2-3 specific reasons why this freelancer matches (or doesn't match) this project.
Respond as JSON only, no markdown: {"score": 85, "reasons": ["Has 3 fintech case studies", "Available immediately"]}`;

        try {
          const timeout = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("AI scoring timeout")), 10_000)
          );

          const aiRes = await Promise.race([
            fetch("https://openrouter.ai/api/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json",
                "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app",
                "X-Title": "PayShield",
              },
              body: JSON.stringify({
                model: "google/gemma-4-31b-it:free",
                messages: [{ role: "user", content: prompt }],
              }),
            }),
            timeout,
          ]);

          const aiData = await aiRes.json();
          const text: string = aiData.choices[0].message.content;

          // Strip markdown code fences if present
          const cleaned = text.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
          const parsed = JSON.parse(cleaned) as { score: number; reasons: string[] };

          matchInserts.push({
            project_id,
            freelancer_id: freelancerId,
            vector_similarity: similarity,
            match_score: Math.max(0, Math.min(100, parsed.score)),
            match_reasons: parsed.reasons ?? [],
            matched_case_study_ids: caseStudies.map((cs) => cs.id),
            status: "pending",
          });
        } catch (aiErr) {
          // AI scoring failed - fall back to vector similarity score and log
          console.error(`[matching] AI scoring failed for freelancer ${freelancerId}:`, aiErr instanceof Error ? aiErr.message : aiErr);
          matchInserts.push({
            project_id,
            freelancer_id: freelancerId,
            vector_similarity: similarity,
            match_score: Math.round(similarity * 100),
            match_reasons: ["Matched by specialty embedding similarity"],
            matched_case_study_ids: caseStudies.map((cs) => cs.id),
            status: "pending",
          });
        }
      })
    );

    if (matchInserts.length === 0) {
      return NextResponse.json({ matches: [] });
    }

    // Upsert matches (ignore duplicates via UNIQUE constraint)
    const { data: insertedMatches, error: insertError } = await adminClient
      .from("matches")
      .upsert(matchInserts, { onConflict: "project_id,freelancer_id" })
      .select();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ matches: insertedMatches ?? [] } as { matches: Match[] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
