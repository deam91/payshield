import { describe, expect, it } from "vitest";
import {
  handleExpensesCreate,
  handleExpensesDelete,
  handleExpensesGet,
  handleExpensesList,
  handleExpensesUpdate,
} from "./expenses";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_EXPENSE = {
  id: "exp-1",
  user_id: "test-user-id",
  project_id: null,
  client_id: null,
  amount: 49.99,
  currency: "USD",
  category: "software",
  description: "Figma subscription",
  date: "2026-01-15",
  receipt_url: null,
  is_billable: false,
  created_at: "2026-01-15T00:00:00Z",
};

describe("expenses_list", () => {
  it("returns expenses", async () => {
    const supabase = createMockSupabase({
      expenses: { data: [MOCK_EXPENSE], error: null },
    });
    const result = await handleExpensesList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("expenses_create", () => {
  it("creates an expense with tier check", async () => {
    const supabase = createMockSupabase({
      expenses: { data: MOCK_EXPENSE, error: null },
    });
    const result = await handleExpensesCreate(supabase as any, TEST_PROFILE, {
      amount: 49.99,
      category: "software",
      description: "Figma subscription",
      date: "2026-01-15",
      currency: "USD",
      is_billable: false,
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("expenses_delete", () => {
  it("deletes an expense", async () => {
    const supabase = createMockSupabase({
      expenses: { data: null, error: null },
    });
    const result = await handleExpensesDelete(supabase as any, { id: "exp-1" });
    expect(result.isError).toBeUndefined();
  });
});
