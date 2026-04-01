import { describe, expect, it } from "vitest";
import {
  handleProjectsCreate,
  handleProjectsDelete,
  handleProjectsGet,
  handleProjectsList,
  handleProjectsUpdate,
} from "./projects";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_PROJECT = {
  id: "proj-1",
  user_id: "test-user-id",
  client_id: "client-1",
  name: "Website Redesign",
  description: "Complete site overhaul",
  hourly_rate: 150,
  rate_type: "hourly",
  budget: 10000,
  status: "active",
  created_at: "2026-01-15T00:00:00Z",
};

describe("projects_list", () => {
  it("returns projects", async () => {
    const supabase = createMockSupabase({
      projects: { data: [MOCK_PROJECT], error: null },
    });
    const result = await handleProjectsList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });

  it("filters by status", async () => {
    const supabase = createMockSupabase({
      projects: { data: [MOCK_PROJECT], error: null },
    });
    const result = await handleProjectsList(supabase as any, { status: "active" });
    expect(result.isError).toBeUndefined();
  });

  it("returns error on db failure", async () => {
    const supabase = createMockSupabase({
      projects: { data: null, error: { message: "db error" } },
    });
    const result = await handleProjectsList(supabase as any, {});
    expect(result.isError).toBe(true);
  });
});

describe("projects_get", () => {
  it("returns project with summary", async () => {
    const supabase = createMockSupabase({
      projects: { data: MOCK_PROJECT, error: null },
      time_entries: { data: [{ id: "t-1", duration_minutes: 120, is_billable: true }], error: null },
      tasks: { data: [{ id: "task-1", status: "done" }, { id: "task-2", status: "pending" }], error: null },
      expenses: { data: [{ id: "exp-1", amount: 500 }], error: null },
    });
    const result = await handleProjectsGet(supabase as any, { id: "proj-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.summary.total_hours).toBe(2);
    expect(parsed.summary.total_tasks).toBe(2);
    expect(parsed.summary.tasks_done).toBe(1);
    expect(parsed.summary.total_expenses).toBe(500);
  });

  it("returns not_found when project missing", async () => {
    const supabase = createMockSupabase({
      projects: { data: null, error: { message: "not found" } },
      time_entries: { data: [], error: null },
      tasks: { data: [], error: null },
      expenses: { data: [], error: null },
    });
    const result = await handleProjectsGet(supabase as any, { id: "bad-id" });
    expect(result.isError).toBe(true);
  });
});

describe("projects_create", () => {
  it("creates a project when under tier limit", async () => {
    const supabase = createMockSupabase({
      projects: { data: MOCK_PROJECT, error: null },
    });
    const result = await handleProjectsCreate(supabase as any, TEST_PROFILE, {
      name: "Website Redesign",
      rate_type: "hourly",
    });
    expect(result.isError).toBeUndefined();
  });

  it("returns tier limit error when free plan is maxed", async () => {
    const freeProfile = { ...TEST_PROFILE, subscription_tier: "free" as const };
    // Mock count = 3 (free limit is 3)
    const supabase = createMockSupabase({
      projects: { data: null, count: 3, error: null } as any,
    });
    // Override the count response
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === "projects") {
        const builder: any = {};
        const methods = ["select", "eq", "neq", "or", "and", "order", "limit", "ilike",
          "insert", "update", "delete", "in", "is", "not", "single", "maybeSingle",
          "gte", "lte", "gt", "lt", "range"];
        for (const method of methods) {
          builder[method] = () => builder;
        }
        builder.then = (fn: any) => Promise.resolve({ data: null, count: 3, error: null }).then(fn);
        return builder;
      }
      return supabase.from(table);
    });
    const result = await handleProjectsCreate(supabase as any, freeProfile, {
      name: "New Project",
      rate_type: "hourly",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("tier_limit");
  });
});

describe("projects_update", () => {
  it("updates a project", async () => {
    const updated = { ...MOCK_PROJECT, name: "New Name" };
    const supabase = createMockSupabase({
      projects: { data: updated, error: null },
    });
    const result = await handleProjectsUpdate(supabase as any, {
      id: "proj-1",
      name: "New Name",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("New Name");
  });

  it("returns not_found on error", async () => {
    const supabase = createMockSupabase({
      projects: { data: null, error: { message: "not found" } },
    });
    const result = await handleProjectsUpdate(supabase as any, { id: "bad-id" });
    expect(result.isError).toBe(true);
  });
});

describe("projects_delete", () => {
  it("archives project with dependencies instead of deleting", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: [{ id: "t-1" }], error: null },
      tasks: { data: [], error: null },
      projects: { data: { ...MOCK_PROJECT, status: "archived" }, error: null },
    });
    const result = await handleProjectsDelete(supabase as any, {
      id: "proj-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.status).toBe("archived");
  });

  it("hard deletes project with no dependencies", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: [], error: null },
      tasks: { data: [], error: null },
      projects: { data: null, error: null },
    });
    const result = await handleProjectsDelete(supabase as any, { id: "proj-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.deleted).toBe(true);
    expect(parsed.id).toBe("proj-1");
  });
});
