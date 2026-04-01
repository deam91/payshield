import { describe, it, expect, beforeEach, vi } from "vitest";
import { RateLimiter } from "./rate-limiter";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
    vi.useFakeTimers();
  });

  it("allows requests under the free limit", () => {
    for (let i = 0; i < 60; i++) {
      expect(limiter.check("user-1", "free").allowed).toBe(true);
    }
  });

  it("blocks requests over the free limit", () => {
    for (let i = 0; i < 60; i++) {
      limiter.check("user-1", "free");
    }
    const result = limiter.check("user-1", "free");
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("allows more requests for pro users", () => {
    for (let i = 0; i < 120; i++) {
      expect(limiter.check("user-1", "pro").allowed).toBe(true);
    }
  });

  it("blocks pro users over their limit", () => {
    for (let i = 0; i < 120; i++) {
      limiter.check("user-1", "pro");
    }
    expect(limiter.check("user-1", "pro").allowed).toBe(false);
  });

  it("resets after the window expires", () => {
    for (let i = 0; i < 60; i++) {
      limiter.check("user-1", "free");
    }
    expect(limiter.check("user-1", "free").allowed).toBe(false);

    vi.advanceTimersByTime(60_000);
    expect(limiter.check("user-1", "free").allowed).toBe(true);
  });

  it("tracks users independently", () => {
    for (let i = 0; i < 60; i++) {
      limiter.check("user-1", "free");
    }
    expect(limiter.check("user-1", "free").allowed).toBe(false);
    expect(limiter.check("user-2", "free").allowed).toBe(true);
  });
});
