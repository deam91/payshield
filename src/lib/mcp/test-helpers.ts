import { vi } from "vitest";
import type { Profile } from "@/types";

export function createMockSupabaseQuery(response: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  const methods = [
    "select", "eq", "neq", "or", "and", "order", "limit", "ilike",
    "insert", "update", "delete", "in", "is", "not", "single",
    "maybeSingle", "gte", "lte", "gt", "lt", "range",
  ];
  for (const method of methods) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (onfulfilled: (value: unknown) => unknown) =>
    Promise.resolve(response).then(onfulfilled);
  (builder as Record<string, unknown>)[Symbol.toStringTag] = "SupabaseQueryBuilder";
  return builder;
}

export function createMockSupabase(
  tableResponses: Record<string, { data: unknown; error: unknown }>
) {
  const queryMap = new Map<string, ReturnType<typeof createMockSupabaseQuery>>();
  for (const [table, response] of Object.entries(tableResponses)) {
    queryMap.set(table, createMockSupabaseQuery(response));
  }
  return {
    from: vi.fn((table: string) => {
      const query = queryMap.get(table);
      if (!query) {
        return createMockSupabaseQuery({
          data: null,
          error: { message: `No mock for table: ${table}` },
        });
      }
      return query;
    }),
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "test-user-id", email: "test@example.com" } },
        error: null,
      }),
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({ data: { path: "test/path" }, error: null }),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl: "https://example.com/file.pdf" } })),
        createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "https://example.com/signed" }, error: null }),
      })),
    },
  };
}

export const TEST_PROFILE: Profile = {
  id: "test-user-id",
  display_name: "Test User",
  business_name: "Test Co",
  logo_url: null,
  email: "test@example.com",
  default_payment_terms_days: 30,
  stripe_customer_id: null,
  signing_provider: null,
  signing_access_token: null,
  signing_refresh_token: null,
  address_line1: null,
  address_line2: null,
  country: null,
  phone: null,
  tax_id: null,
  late_fee_type: "percentage",
  late_fee_value: 5,
  late_fee_grace_days: 7,
  subscription_tier: "pro",
  tos_accepted_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
};
