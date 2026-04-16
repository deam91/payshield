import type { SupabaseClient } from "@supabase/supabase-js";

const LEAD_LIMIT = 5;
const LEAD_WINDOW_MS = 60 * 60 * 1000; // 1 hour

/**
 * Resolve the requesting IP from edge/proxy headers Vercel sets.
 * `x-forwarded-for` can contain a comma-separated chain (client, proxy, …);
 * the leftmost entry is the original client. Falls back to a sentinel so the
 * rate-limit RPC always has a key to insert against (worst case: all
 * unidentified requests share a bucket — fail-safe, not fail-open).
 */
export function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

export async function checkLeadRateLimit(
  supabase: SupabaseClient,
  ip: string
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const { data, error } = await supabase.rpc("lead_rate_limit_check", {
    p_ip: ip,
    p_limit: LEAD_LIMIT,
    p_window_ms: LEAD_WINDOW_MS,
  });

  if (error) {
    console.error("Lead rate limit check failed, allowing request:", error.message);
    return { allowed: true };
  }

  const result = data as { allowed: boolean; retry_after_seconds?: number };
  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retry_after_seconds ?? undefined,
  };
}
