import { describe, it, expect } from "vitest";
import {
  handleClientsList,
  handleClientsGet,
  handleClientsCreate,
  handleClientsUpdate,
  handleClientsDelete,
  handleClientsPaymentScore,
} from "./clients";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_CLIENT = {
  id: "client-1",
  user_id: "test-user-id",
  name: "Acme Corp",
  email: "billing@acme.com",
  company: "Acme Corporation",
  phone: null,
  address_line1: null,
  address_line2: null,
  country: null,
  notes: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("clients_list", () => {
  it("returns all clients", async () => {
    const supabase = createMockSupabase({
      clients: { data: [MOCK_CLIENT], error: null },
    });
    const result = await handleClientsList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].name).toBe("Acme Corp");
  });

  it("returns provider_error on database failure", async () => {
    const supabase = createMockSupabase({
      clients: { data: null, error: { message: "connection failed" } },
    });
    const result = await handleClientsList(supabase as any, {});
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("provider_error");
  });
});

describe("clients_get", () => {
  it("returns a single client", async () => {
    const supabase = createMockSupabase({
      clients: { data: MOCK_CLIENT, error: null },
    });
    const result = await handleClientsGet(supabase as any, { id: "client-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("Acme Corp");
  });

  it("returns not_found for missing client", async () => {
    const supabase = createMockSupabase({
      clients: { data: null, error: { code: "PGRST116" } },
    });
    const result = await handleClientsGet(supabase as any, { id: "nonexistent" });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
  });
});

describe("clients_create", () => {
  it("creates and returns new client", async () => {
    const supabase = createMockSupabase({
      clients: { data: MOCK_CLIENT, error: null },
    });
    const result = await handleClientsCreate(supabase as any, TEST_PROFILE, {
      name: "Acme Corp",
      email: "billing@acme.com",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("Acme Corp");
  });
});

describe("clients_update", () => {
  it("updates and returns client", async () => {
    const supabase = createMockSupabase({
      clients: { data: { ...MOCK_CLIENT, name: "Updated Corp" }, error: null },
    });
    const result = await handleClientsUpdate(supabase as any, {
      id: "client-1",
      name: "Updated Corp",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("Updated Corp");
  });
});

describe("clients_delete", () => {
  it("deletes client with no dependencies", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [], error: null },
      contracts: { data: [], error: null },
      clients: { data: MOCK_CLIENT, error: null },
    });
    const result = await handleClientsDelete(supabase as any, { id: "client-1" });
    expect(result.isError).toBeUndefined();
  });

  it("returns dependency_conflict when client has invoices", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [{ id: "inv-1" }], error: null },
      contracts: { data: [], error: null },
      clients: { data: null, error: null },
    });
    const result = await handleClientsDelete(supabase as any, { id: "client-1" });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("dependency_conflict");
  });
});

describe("clients_payment_score", () => {
  it("returns payment score breakdown", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [
          { id: "inv-1", status: "paid", amount: 1000, due_date: "2026-01-01", paid_date: "2026-01-02" },
          { id: "inv-2", status: "overdue", amount: 500, due_date: "2026-02-01", paid_date: null },
        ],
        error: null,
      },
    });
    const result = await handleClientsPaymentScore(supabase as any, { client_id: "client-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.total_invoices).toBe(2);
    expect(parsed.paid_count).toBe(1);
    expect(parsed.overdue_count).toBe(1);
  });
});
