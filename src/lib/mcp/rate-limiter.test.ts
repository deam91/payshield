import { describe, it, expect, vi } from "vitest";
import { checkRateLimit } from "./rate-limiter";
import type { SupabaseClient } from "@supabase/supabase-js";

function mockSupabase(rpcResult: { data: unknown; error: unknown }) {
  return { rpc: vi.fn().mockResolvedValue(rpcResult) } as unknown as SupabaseClient;
}

describe("checkRateLimit", () => {
  it("returns allowed when RPC says allowed", async () => {
    const sb = mockSupabase({ data: { allowed: true }, error: null });
    const result = await checkRateLimit(sb, "user-1", "free");
    expect(result.allowed).toBe(true);
    expect(sb.rpc).toHaveBeenCalledWith("mcp_rate_limit_check", {
      p_user_id: "user-1",
      p_limit: 60,
    });
  });

  it("returns blocked with retry when RPC says not allowed", async () => {
    const sb = mockSupabase({
      data: { allowed: false, retry_after_seconds: 42 },
      error: null,
    });
    const result = await checkRateLimit(sb, "user-1", "free");
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBe(42);
  });

  it("uses pro limit of 120", async () => {
    const sb = mockSupabase({ data: { allowed: true }, error: null });
    await checkRateLimit(sb, "user-1", "pro");
    expect(sb.rpc).toHaveBeenCalledWith("mcp_rate_limit_check", {
      p_user_id: "user-1",
      p_limit: 120,
    });
  });

  it("fails open when RPC errors", async () => {
    const sb = mockSupabase({ data: null, error: { message: "connection failed" } });
    const result = await checkRateLimit(sb, "user-1", "free");
    expect(result.allowed).toBe(true);
  });
});
