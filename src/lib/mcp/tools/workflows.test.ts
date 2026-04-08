import { describe, expect, it } from "vitest";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";
import {
    handleClientHealthReport,
    handleEndOfDay,
    handleInvoiceFromTime,
    handleMonthlySummary,
    handleNewProjectSetup,
    handleOverdueOverview,
    handleProfitabilityReport,
} from "./workflows";

describe("workflow_monthly_summary", () => {
  it("aggregates monthly data", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [{ amount: 2000, status: "paid" }, {
          amount: 500,
          status: "overdue",
        }],
        error: null,
      },
      time_entries: { data: [{ duration_minutes: 480 }], error: null },
      expenses: { data: [{ amount: 100 }], error: null },
    });
    const result = await handleMonthlySummary(supabase as any, {
      month: "2026-01",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.total_revenue).toBeDefined();
    expect(parsed.total_hours).toBeDefined();
  });
});

describe("workflow_client_health_report", () => {
  it("returns client health data", async () => {
    const supabase = createMockSupabase({
      clients: { data: { id: "c-1", name: "Acme" }, error: null },
      invoices: { data: [{ status: "paid", amount: 1000 }], error: null },
      contracts: { data: [], error: null },
      time_entries: { data: [{ duration_minutes: 120 }], error: null },
      tasks: { data: [{ status: "done" }], error: null },
    });
    const result = await handleClientHealthReport(supabase as any, {
      client_id: "c-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.client.name).toBe("Acme");
  });
});

describe("workflow_end_of_day", () => {
  it("returns daily summary", async () => {
    const supabase = createMockSupabase({
      time_entries: {
        data: [{ duration_minutes: 240, is_running: false }],
        error: null,
      },
      tasks: { data: [{ title: "Task done", status: "done" }], error: null },
    });
    const result = await handleEndOfDay(supabase as any);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.hours_logged).toBeDefined();
  });
});

describe("workflow_overdue_overview", () => {
  it("returns overdue invoices", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [
          { id: "inv-1", invoice_number: "INV-001", amount: 1500, due_date: "2026-01-01" },
        ],
        error: null,
      },
      reminder_stages: { data: [], error: null },
    });
    const result = await handleOverdueOverview(supabase as any);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.total_overdue).toBeDefined();
    expect(parsed.invoices).toBeDefined();
  });
});

describe("workflow_profitability_report", () => {
  it("calculates profit and margin", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [{ amount: 5000, status: "paid" }], error: null },
      expenses: { data: [{ amount: 1000 }], error: null },
      time_entries: { data: [{ duration_minutes: 600, is_billable: true }], error: null },
    });
    const result = await handleProfitabilityReport(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.revenue).toBe(5000);
    expect(parsed.expenses).toBe(1000);
    expect(parsed.profit).toBe(4000);
    expect(parsed.margin).toBe(80);
    expect(parsed.effective_hourly_rate).toBeDefined();
  });
});

describe("workflow_new_project_setup", () => {
  it("creates a project without contract", async () => {
    const supabase = createMockSupabase({
      projects: { data: { id: "p-1", name: "New Project" }, error: null },
    });
    const result = await handleNewProjectSetup(supabase as any, TEST_PROFILE, {
      project_name: "New Project",
      client_id: "c-1",
      rate_type: "hourly",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.project).toBeDefined();
    expect(parsed.contract).toBeNull();
    expect(parsed.message).toContain("New Project");
  });

  it("creates a project with a contract", async () => {
    const supabase = createMockSupabase({
      projects: { data: { id: "p-1", name: "New Project" }, error: null },
      contracts: { data: { id: "ct-1", title: "New Project - retainer" }, error: null },
    });
    const result = await handleNewProjectSetup(supabase as any, TEST_PROFILE, {
      project_name: "New Project",
      client_id: "c-1",
      rate_type: "hourly",
      contract_template: "retainer",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.project).toBeDefined();
    expect(parsed.contract).toBeDefined();
    expect(parsed.message).toContain("with draft contract");
  });
});

describe("workflow_invoice_from_time", () => {
  it("returns not_found when no entries", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: [], error: null },
    });
    const result = await handleInvoiceFromTime(supabase as any, {});
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
  });

  it("generates line items from time entries", async () => {
    const supabase = createMockSupabase({
      time_entries: {
        data: [
          {
            id: "te-1",
            description: "Design work",
            duration_minutes: 120,
            is_billable: true,
            project: { name: "Acme Website", hourly_rate: 100, client_id: "c-1" },
          },
        ],
        error: null,
      },
    });
    const result = await handleInvoiceFromTime(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.draft_line_items).toHaveLength(1);
    expect(parsed.total_amount).toBe(200);
    expect(parsed.total_hours).toBe(2);
  });
});

// Satisfy unused import lint
void TEST_PROFILE;
