import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateExpense, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const expensesListSchema = z.object({
  category: z.enum([
    "software",
    "travel",
    "equipment",
    "office",
    "marketing",
    "meals",
    "other",
  ]).optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  is_billable: z.boolean().optional(),
  project_id: z.string().optional(),
});

const expensesGetSchema = z.object({ id: z.string() });

const expensesCreateSchema = z.object({
  amount: z.number(),
  category: z.enum([
    "software",
    "travel",
    "equipment",
    "office",
    "marketing",
    "meals",
    "other",
  ]),
  description: z.string(),
  date: z.string(),
  currency: z.string().optional().default("USD"),
  project_id: z.string().optional(),
  client_id: z.string().optional(),
  is_billable: z.boolean().optional().default(false),
  receipt_url: z.string().optional(),
});

const expensesUpdateSchema = z.object({
  id: z.string(),
  amount: z.number().optional(),
  category: z.enum([
    "software",
    "travel",
    "equipment",
    "office",
    "marketing",
    "meals",
    "other",
  ]).optional(),
  description: z.string().optional(),
  date: z.string().optional(),
  is_billable: z.boolean().optional(),
});

const expensesDeleteSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleExpensesList(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesListSchema>,
) {
  let query = supabase.from("expenses").select(
    "*, project:projects(name), client:clients(name)",
  ).order("date", { ascending: false });
  if (params.category) query = query.eq("category", params.category);
  if (params.date_from) query = query.gte("date", params.date_from);
  if (params.date_to) query = query.lte("date", params.date_to);
  if (params.is_billable !== undefined) {
    query = query.eq("is_billable", params.is_billable);
  }
  if (params.project_id) query = query.eq("project_id", params.project_id);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleExpensesGet(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesGetSchema>,
) {
  const { data, error } = await supabase.from("expenses").select(
    "*, project:projects(*), client:clients(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Expense not found");
  return toolResult(data);
}

export async function handleExpensesCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof expensesCreateSchema>,
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString();
  const { count } = await supabase
    .from("expenses")
    .select("id", { count: "exact", head: true })
    .gte("created_at", monthStart);

  if (!canCreateExpense(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "expensesPerMonth");
    return tierLimitError("expenses per month", limit, count ?? 0);
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      user_id: profile.id,
      amount: params.amount,
      category: params.category,
      description: params.description,
      date: params.date,
      currency: params.currency ?? "USD",
      project_id: params.project_id ?? null,
      client_id: params.client_id ?? null,
      is_billable: params.is_billable ?? false,
      receipt_url: params.receipt_url ?? null,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleExpensesUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data, error } = await supabase.from("expenses").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Expense not found");
  return toolResult(data);
}

export async function handleExpensesDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesDeleteSchema>,
) {
  const { error } = await supabase.from("expenses").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

// --- Registration ---

export function registerExpenseTools(server: McpServer) {
  server.registerTool("expenses_list", {
    description: "List expenses with filters (category, date range, billable)",
    inputSchema: expensesListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesList(supabase, params);
  });

  server.registerTool("expenses_get", {
    description: "Get a single expense",
    inputSchema: expensesGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesGet(supabase, params);
  });

  server.registerTool("expenses_create", {
    description: "Log an expense (amount, category, date, receipt, billable)",
    inputSchema: expensesCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleExpensesCreate(supabase, profile, params);
  });

  server.registerTool("expenses_update", {
    description: "Update an expense",
    inputSchema: expensesUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesUpdate(supabase, params);
  });

  server.registerTool("expenses_delete", {
    description: "Delete an expense",
    inputSchema: expensesDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesDelete(supabase, params);
  });
}
