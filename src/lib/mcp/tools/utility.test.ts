import { describe, expect, it } from "vitest";
import {
  handleExportCsv,
  handleNotificationsList,
  handleSearch,
} from "./utility";
import { createMockSupabase } from "../test-helpers";

describe("search", () => {
  it("searches across all entities", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [{
          id: "inv-1",
          invoice_number: "INV-001",
          amount: 1000,
          client: { name: "Acme" },
        }],
        error: null,
      },
      clients: { data: [], error: null },
      contracts: { data: [], error: null },
      projects: { data: [], error: null },
      tasks: { data: [], error: null },
      expenses: { data: [], error: null },
    });
    const result = await handleSearch(supabase as any, { query: "INV-001" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.length).toBeGreaterThan(0);
  });

  it("rejects queries shorter than 2 characters", async () => {
    const supabase = createMockSupabase({});
    const result = await handleSearch(supabase as any, { query: "a" });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("validation_error");
  });

  it("returns empty results when no matches", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [], error: null },
      clients: { data: [], error: null },
      contracts: { data: [], error: null },
      projects: { data: [], error: null },
      tasks: { data: [], error: null },
      expenses: { data: [], error: null },
    });
    const result = await handleSearch(supabase as any, { query: "nomatches" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(0);
  });
});

describe("export_csv", () => {
  it("exports invoices data", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [{ invoice_number: "INV-001", status: "paid", amount: 1000, currency: "USD", due_date: "2026-02-01", paid_date: "2026-01-30", created_at: "2026-01-01", client: { name: "Acme" } }],
        error: null,
      },
    });
    const result = await handleExportCsv(supabase as any, { type: "invoices" });
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.type).toBe("invoices");
    expect(parsed.count).toBe(1);
  });

  it("exports expenses data", async () => {
    const supabase = createMockSupabase({
      expenses: {
        data: [{ date: "2026-01-15", description: "Lunch", category: "meals", amount: 25, currency: "USD", is_billable: false }],
        error: null,
      },
    });
    const result = await handleExportCsv(supabase as any, { type: "expenses" });
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.type).toBe("expenses");
  });
});

describe("notifications_list", () => {
  it("returns empty list with no errors", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [], error: null },
      reminder_stages: { data: [], error: null },
    });
    const result = await handleNotificationsList(supabase as any, { limit: 20 });
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.overdue_invoices).toHaveLength(0);
    expect(parsed.pending_reminders).toHaveLength(0);
  });

  it("returns overdue invoices and pending reminders", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [{ id: "inv-1", invoice_number: "INV-001", amount: 500, due_date: "2026-01-01", client: { name: "Acme" } }],
        error: null,
      },
      reminder_stages: {
        data: [{ id: "rem-1", invoice_id: "inv-1", stage: 1, scheduled_for: "2026-01-05T00:00:00Z" }],
        error: null,
      },
    });
    const result = await handleNotificationsList(supabase as any, { limit: 10 });
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.overdue_invoices).toHaveLength(1);
    expect(parsed.pending_reminders).toHaveLength(1);
  });
});
