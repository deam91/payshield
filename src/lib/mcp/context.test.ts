import { describe, it, expect } from "vitest";
import { requestContext, getRequestContext } from "./context";
import { TEST_PROFILE, createMockSupabase } from "./test-helpers";

describe("requestContext", () => {
  it("stores and retrieves context within run callback", async () => {
    const supabase = createMockSupabase({});
    const store = { supabase: supabase as any, profile: TEST_PROFILE };

    await requestContext.run(store, async () => {
      const ctx = getRequestContext();
      expect(ctx.profile.id).toBe("test-user-id");
      expect(ctx.supabase).toBe(supabase);
    });
  });

  it("throws when accessed outside of run callback", () => {
    expect(() => getRequestContext()).toThrow("MCP request context not available");
  });
});
