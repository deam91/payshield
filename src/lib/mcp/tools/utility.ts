import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const searchSchema = z.object({
  query: z.string().min(2).describe("Search query (minimum 2 characters)"),
});

const exportCsvSchema = z.object({
  type: z.enum(["invoices", "expenses", "time"]).describe(
    "Data type to export",
  ),
});

const notificationsListSchema = z.object({
  limit: z.number().optional().default(20),
});

// --- Handlers ---

export async function handleSearch(
  supabase: SupabaseClient,
  params: z.infer<typeof searchSchema>,
) {
  if (params.query.length < 2) {
    return toolError("validation_error", "Query must be at least 2 characters");
  }

  const pattern = `%${params.query}%`;

  const [invoices, clients, contracts, projects, tasks, expenses] =
    await Promise.all([
      supabase.from("invoices").select(
        "id, invoice_number, amount, client:clients(name)",
      ).ilike("invoice_number", pattern).limit(5),
      supabase.from("clients").select("id, name, email, company").or(
        `name.ilike.${pattern},email.ilike.${pattern},company.ilike.${pattern}`,
      ).limit(5),
      supabase.from("contracts").select("id, title, status").ilike(
        "title",
        pattern,
      ).limit(5),
      supabase.from("projects").select("id, name, status").ilike(
        "name",
        pattern,
      ).limit(5),
      supabase.from("tasks").select("id, title, status").ilike("title", pattern)
        .limit(5),
      supabase.from("expenses").select("id, description, amount, category")
        .ilike("description", pattern).limit(5),
    ]);

  const results: Array<
    { category: string; id: string; title: string; subtitle: string | null }
  > = [];

  for (const inv of invoices.data ?? []) {
    const client = inv.client as unknown as { name: string } | null;
    results.push({
      category: "Invoices",
      id: inv.id,
      title: inv.invoice_number,
      subtitle: client?.name ?? null,
    });
  }
  for (const c of clients.data ?? []) {
    results.push({
      category: "Clients",
      id: c.id,
      title: c.name,
      subtitle: c.company ?? c.email,
    });
  }
  for (const c of contracts.data ?? []) {
    results.push({
      category: "Contracts",
      id: c.id,
      title: c.title,
      subtitle: c.status,
    });
  }
  for (const p of projects.data ?? []) {
    results.push({
      category: "Projects",
      id: p.id,
      title: p.name,
      subtitle: p.status,
    });
  }
  for (const t of tasks.data ?? []) {
    results.push({
      category: "Tasks",
      id: t.id,
      title: t.title,
      subtitle: t.status,
    });
  }
  for (const e of expenses.data ?? []) {
    results.push({
      category: "Expenses",
      id: e.id,
      title: e.description,
      subtitle: `${e.category} - $${e.amount}`,
    });
  }

  return toolResult(results);
}

export async function handleExportCsv(
  supabase: SupabaseClient,
  params: z.infer<typeof exportCsvSchema>,
) {
  let data: unknown[] | null = null;
  let error: unknown = null;

  if (params.type === "invoices") {
    const result = await supabase.from("invoices").select(
      "invoice_number, status, amount, currency, due_date, paid_date, created_at, client:clients(name)",
    ).order("created_at", { ascending: false });
    data = result.data;
    error = result.error;
  } else if (params.type === "expenses") {
    const result = await supabase.from("expenses").select(
      "date, description, category, amount, currency, is_billable",
    ).order("date", { ascending: false });
    data = result.data;
    error = result.error;
  } else {
    const result = await supabase.from("time_entries").select(
      "start_time, end_time, duration_minutes, is_billable, description, project:projects(name)",
    ).order("start_time", { ascending: false });
    data = result.data;
    error = result.error;
  }

  if (error) return toolError("provider_error", (error as any).message);
  return toolResult({ type: params.type, count: data?.length ?? 0, data });
}

export async function handleNotificationsList(
  supabase: SupabaseClient,
  params: z.infer<typeof notificationsListSchema>,
) {
  const [{ data: overdueInvoices }, { data: pendingReminders }] = await Promise
    .all([
      supabase.from("invoices").select(
        "id, invoice_number, amount, due_date, client:clients(name)",
      ).eq("status", "overdue").order("due_date").limit(params.limit ?? 20),
      supabase.from("reminder_stages").select(
        "id, invoice_id, stage, scheduled_for",
      ).is("sent_at", null).eq("is_paused", false).eq("is_skipped", false).lte(
        "scheduled_for",
        new Date().toISOString(),
      ).limit(params.limit ?? 20),
    ]);

  return toolResult({
    overdue_invoices: overdueInvoices ?? [],
    pending_reminders: pendingReminders ?? [],
  });
}

// --- Registration ---

export function registerUtilityTools(server: McpServer) {
  server.registerTool("search", {
    description:
      "Global search across all entities (invoices, clients, contracts, projects, tasks, expenses)",
    inputSchema: searchSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleSearch(supabase, params);
  });

  server.registerTool("export_csv", {
    description:
      "Export data as structured JSON (invoices, time, expenses) - ready for CSV conversion",
    inputSchema: exportCsvSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExportCsv(supabase, params);
  });

  server.registerTool("notifications_list", {
    description:
      "Get recent notifications (overdue invoices and pending reminders)",
    inputSchema: notificationsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleNotificationsList(supabase, params);
  });
}
