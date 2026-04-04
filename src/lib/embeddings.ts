/**
 * Triggers the generate-embeddings Supabase edge function asynchronously.
 * Fire-and-forget — does not block the calling request.
 */
export async function triggerEmbedding(params: {
  type: "profile" | "case_study" | "project";
  id: string;
  user_id: string;
  text: string;
}): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-embeddings`;
  fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify(params),
  }).catch(() => {}); // fire and forget
}
