import type { SubscriptionTier } from "@/types";
import type { SupabaseClient } from "@supabase/supabase-js";

const LIMITS: Record<SubscriptionTier, number> = {
  free: 0,
  pro: 5,
};

export async function checkAiRateLimit(
  supabase: SupabaseClient,
  userId: string,
  tier: SubscriptionTier,
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const limit = LIMITS[tier];

  if (limit === 0) {
    return { allowed: false, retryAfterSeconds: 0 };
  }

  const { data, error } = await supabase.rpc("ai_rate_limit_check", {
    p_user_id: userId,
    p_limit: limit,
  });

  if (error) {
    console.error("AI rate limit check failed, allowing request:", error.message);
    return { allowed: true };
  }

  const result = data as { allowed: boolean; retry_after_seconds?: number };
  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retry_after_seconds ?? undefined,
  };
}
