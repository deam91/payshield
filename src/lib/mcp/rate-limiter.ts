import type { SubscriptionTier } from "@/types";
import type { SupabaseClient } from "@supabase/supabase-js";

const LIMITS: Record<SubscriptionTier, number> = {
  free: 60,
  pro: 120,
};

export async function checkRateLimit(
  supabase: SupabaseClient,
  userId: string,
  tier: SubscriptionTier,
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const limit = LIMITS[tier];

  const { data, error } = await supabase.rpc("mcp_rate_limit_check", {
    p_user_id: userId,
    p_limit: limit,
  });

  if (error) {
    // Fail open — if the rate-limit RPC is unavailable, don't block the user.
    // Logging ensures we notice if this happens persistently.
    console.error("Rate limit check failed, allowing request:", error.message);
    return { allowed: true };
  }

  const result = data as { allowed: boolean; retry_after_seconds?: number };
  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retry_after_seconds ?? undefined,
  };
}
