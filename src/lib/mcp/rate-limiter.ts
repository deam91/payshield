import type { SubscriptionTier } from "@/types";

const LIMITS: Record<SubscriptionTier, number> = {
  free: 60,
  pro: 120,
};

const WINDOW_MS = 60_000;

interface UserWindow {
  count: number;
  windowStart: number;
}

export class RateLimiter {
  private windows = new Map<string, UserWindow>();

  check(userId: string, tier: SubscriptionTier): { allowed: boolean; retryAfterSeconds?: number } {
    const now = Date.now();
    const limit = LIMITS[tier];
    const existing = this.windows.get(userId);

    if (!existing || now - existing.windowStart >= WINDOW_MS) {
      this.windows.set(userId, { count: 1, windowStart: now });
      return { allowed: true };
    }

    if (existing.count >= limit) {
      const retryAfterSeconds = Math.ceil((existing.windowStart + WINDOW_MS - now) / 1000);
      return { allowed: false, retryAfterSeconds };
    }

    existing.count++;
    return { allowed: true };
  }
}
