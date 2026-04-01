import type { Profile } from "@/types";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const monthlySummarySchema = z.object({
  month: z.string().describe("Month in YYYY-MM format"),
});

const clientHealthSchema = z.object({
  client_id: z.string(),
});

const overdueOverviewSchema = z.object({});

const profitabilitySchema = z.object({
  project_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
});

const newProjectSetupSchema = z.object({
  project_name: z.string(),
  client_id: z.string(),
  description: z.string().optional(),
  rate_type: z.enum(["hourly", "fixed"]).optional().default("hourly"),
  hourly_rate: z.number().optional(),
  budget: z.number().optional(),
  contract_template: z.string().optional().describe(
    "Optional: service_agreement, project_based, retainer, nda, subcontractor",
  ),
});

const invoiceFromTimeSchema = z.object({
  client_id: z.string().optional(),
  project_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
});

const endOfDaySchema = z.object({});

// --- Handlers ---

export async function handleMonthlySummary(
  supabase: SupabaseClient,
  params: z.infer<typeof monthlySummarySchema>,
) {
  const [year, month] = params.month.split("-").map(Number);
  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

  const [{ data: invoices }, { data: timeEntries }, { data: expenses }] =
    await Promise.all([
      supabase.from("invoices").select("amount, status, client:clients(name)")
        .gte("created_at", startDate).lte("created_at", endDate),
      supabase.from("time_entries").select("duration_minutes, is_billable").gte(
        "start_time",
        startDate,
      ).lte("start_time", endDate),
      supabase.from("expenses").select("amount, category").gte(
        "date",
        params.month + "-01",
      ).lte("date", endDate),
    ]);

  const all = invoices ?? [];
  const paid = all.filter((i) => i.status === "paid");
  const overdue = all.filter((i) => i.status === "overdue");
  const totalMinutes = (timeEntries ?? []).reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0,
  );
  const totalExpenses = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0);

  const clientRevenue = new Map<string, number>();
  for (const inv of paid) {
    const name = (inv.client as unknown as { name: string } | null)?.name ??
      "Unknown";
    clientRevenue.set(name, (clientRevenue.get(name) ?? 0) + inv.amount);
  }
  const topClients = [...clientRevenue.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, revenue]) => ({ name, revenue }));

  return toolResult({
    month: params.month,
    total_revenue: paid.reduce((sum, i) => sum + i.amount, 0),
    outstanding_amount: overdue.reduce((sum, i) => sum + i.amount, 0),
    invoices_created: all.length,
    invoices_paid: paid.length,
    invoices_overdue: overdue.length,
    total_hours: Math.round(totalMinutes / 60 * 100) / 100,
    billable_hours: Math.round(
      (timeEntries ?? []).filter((e) => e.is_billable).reduce(
        (s, e) => s + (e.duration_minutes ?? 0),
        0,
      ) / 60 * 100,
    ) / 100,
    total_expenses: totalExpenses,
    top_clients: topClients,
  });
}

export async function handleClientHealthReport(
  supabase: SupabaseClient,
  params: z.infer<typeof clientHealthSchema>,
) {
  const [
    { data: client, error },
    { data: invoices },
    { data: contracts },
    { data: timeEntries },
    { data: tasks },
  ] = await Promise.all([
    supabase.from("clients").select("*").eq("id", params.client_id).single(),
    supabase.from("invoices").select("id, status, amount, due_date, paid_date")
      .eq("client_id", params.client_id),
    supabase.from("contracts").select("id, title, status").eq(
      "client_id",
      params.client_id,
    ),
    supabase.from("time_entries").select(
      "duration_minutes, is_billable, project:projects!inner(client_id)",
    ).eq("project:projects.client_id", params.client_id),
    supabase.from("tasks").select(
      "id, status, project:projects!inner(client_id)",
    ).eq("project:projects.client_id", params.client_id),
  ]);

  if (error || !client) return toolError("not_found", "Client not found");

  const all = invoices ?? [];
  const paid = all.filter((i) => i.status === "paid");
  const overdue = all.filter((i) => i.status === "overdue");
  const totalMinutes = (timeEntries ?? []).reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0,
  );

  return toolResult({
    client,
    invoices: {
      total: all.length,
      paid: paid.length,
      overdue: overdue.length,
      total_amount: all.reduce((s, i) => s + i.amount, 0),
      paid_amount: paid.reduce((s, i) => s + i.amount, 0),
      payment_rate: all.length > 0
        ? Math.round((paid.length / all.length) * 100)
        : 100,
    },
    contracts: {
      total: contracts?.length ?? 0,
      active: (contracts ?? []).filter((c) =>
        c.status === "active" || c.status === "signed_by_both"
      ).length,
    },
    time: {
      total_hours: Math.round(totalMinutes / 60 * 100) / 100,
    },
    tasks: {
      total: tasks?.length ?? 0,
      completed: (tasks ?? []).filter((t) =>
        t.status === "done"
      ).length,
    },
  });
}

export async function handleOverdueOverview(supabase: SupabaseClient) {
  const { data: invoices, error } = await supabase
    .from("invoices")
    .select("id, invoice_number, amount, due_date, client:clients(name, email)")
    .eq("status", "overdue")
    .order("due_date");

  if (error) return toolError("provider_error", error.message);

  const invoiceIds = (invoices ?? []).map((i) => i.id);
  const { data: stages } = invoiceIds.length > 0
    ? await supabase.from("reminder_stages").select(
      "invoice_id, stage, sent_at, is_paused",
    ).in("invoice_id", invoiceIds)
    : { data: [] };

  const stageMap = new Map<string, typeof stages>();
  for (const s of stages ?? []) {
    const existing = stageMap.get(s.invoice_id) ?? [];
    existing.push(s);
    stageMap.set(s.invoice_id, existing);
  }

  const now = new Date();
  const results = (invoices ?? []).map((inv) => {
    const daysOverdue = Math.floor(
      (now.getTime() - new Date(inv.due_date).getTime()) / 86_400_000,
    );
    const invStages = stageMap.get(inv.id) ?? [];
    const lastSent = invStages.filter((s) =>
      s.sent_at
    ).sort((a, b) => (b.sent_at ?? "").localeCompare(a.sent_at ?? ""))[0];

    return {
      ...inv,
      days_overdue: daysOverdue,
      last_reminder_stage: lastSent?.stage ?? null,
      reminder_paused: invStages.some((s) =>
        s.is_paused
      ),
    };
  });

  return toolResult({
    total_overdue: results.length,
    total_amount: results.reduce((s, i) => s + i.amount, 0),
    invoices: results,
  });
}

export async function handleProfitabilityReport(
  supabase: SupabaseClient,
  params: z.infer<typeof profitabilitySchema>,
) {
  let invoiceQuery = supabase.from("invoices").select("amount, status").eq(
    "status",
    "paid",
  );
  let expenseQuery = supabase.from("expenses").select("amount");
  let timeQuery = supabase.from("time_entries").select(
    "duration_minutes, is_billable",
  );

  if (params.project_id) {
    expenseQuery = expenseQuery.eq("project_id", params.project_id);
    timeQuery = timeQuery.eq("project_id", params.project_id);
  }
  if (params.date_from) {
    invoiceQuery = invoiceQuery.gte("created_at", params.date_from);
    expenseQuery = expenseQuery.gte("date", params.date_from);
    timeQuery = timeQuery.gte("start_time", params.date_from);
  }
  if (params.date_to) {
    invoiceQuery = invoiceQuery.lte("created_at", params.date_to);
    expenseQuery = expenseQuery.lte("date", params.date_to);
    timeQuery = timeQuery.lte("start_time", params.date_to);
  }

  const [{ data: invoices }, { data: expenses }, { data: time }] = await Promise
    .all([
      invoiceQuery,
      expenseQuery,
      timeQuery,
    ]);

  const revenue = (invoices ?? []).reduce((s, i) => s + i.amount, 0);
  const totalExpenses = (expenses ?? []).reduce((s, e) => s + e.amount, 0);
  const totalHours =
    (time ?? []).reduce((s, t) => s + (t.duration_minutes ?? 0), 0) / 60;
  const billableHours = (time ?? []).filter((t) => t.is_billable).reduce(
    (s, t) => s + (t.duration_minutes ?? 0),
    0,
  ) / 60;

  return toolResult({
    revenue,
    expenses: totalExpenses,
    profit: revenue - totalExpenses,
    margin: revenue > 0
      ? Math.round((revenue - totalExpenses) / revenue * 100)
      : 0,
    total_hours: Math.round(totalHours * 100) / 100,
    billable_hours: Math.round(billableHours * 100) / 100,
    effective_hourly_rate: billableHours > 0
      ? Math.round(revenue / billableHours * 100) / 100
      : 0,
  });
}

export async function handleNewProjectSetup(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof newProjectSetupSchema>,
) {
  const isHourly = (params.rate_type ?? "hourly") === "hourly";

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      user_id: profile.id,
      name: params.project_name,
      client_id: params.client_id,
      description: params.description ?? null,
      rate_type: params.rate_type ?? "hourly",
      hourly_rate: isHourly ? (params.hourly_rate ?? null) : null,
      budget: isHourly ? null : (params.budget ?? null),
      status: "active",
    })
    .select()
    .single();

  if (projectError) return toolError("provider_error", projectError.message);

  let contract = null;
  if (params.contract_template) {
    const { data: c, error: contractError } = await supabase
      .from("contracts")
      .insert({
        user_id: profile.id,
        title: `${params.project_name} — ${
          params.contract_template.replace(/_/g, " ")
        }`,
        client_id: params.client_id,
        template_used: params.contract_template,
        content_md:
          `# ${params.project_name}\n\nContract template: ${params.contract_template}`,
        status: "draft",
      })
      .select()
      .single();

    if (!contractError) contract = c;
  }

  return toolResult({
    project,
    contract,
    message: `Project "${params.project_name}" created${
      contract ? " with draft contract" : ""
    }`,
  });
}

export async function handleInvoiceFromTime(
  supabase: SupabaseClient,
  params: z.infer<typeof invoiceFromTimeSchema>,
) {
  let query = supabase
    .from("time_entries")
    .select(
      "id, description, duration_minutes, is_billable, project:projects(name, hourly_rate, client_id)",
    )
    .eq("is_billable", true)
    .eq("is_running", false);

  if (params.project_id) query = query.eq("project_id", params.project_id);
  if (params.date_from) query = query.gte("start_time", params.date_from);
  if (params.date_to) query = query.lte("start_time", params.date_to);

  const { data: entries, error } = await query;
  if (error) return toolError("provider_error", error.message);
  if (!entries?.length) {
    return toolError(
      "not_found",
      "No unbilled time entries found matching filters",
    );
  }

  const lineItems = entries.map((e) => {
    const project = e.project as unknown as {
      name: string;
      hourly_rate: number | null;
      client_id: string | null;
    } | null;
    const hours = (e.duration_minutes ?? 0) / 60;
    const rate = project?.hourly_rate ?? 0;
    return {
      description: `${project?.name ?? "Project"}: ${
        e.description ?? "Time entry"
      } (${Math.round(hours * 100) / 100}h)`,
      quantity: Math.round(hours * 100) / 100,
      rate,
      amount: Math.round(hours * rate * 100) / 100,
    };
  });

  const clientId = params.client_id ??
    (entries[0]?.project as unknown as { client_id: string | null })
      ?.client_id ??
    null;

  return toolResult({
    draft_line_items: lineItems,
    client_id: clientId,
    total_amount: lineItems.reduce((s, l) => s + l.amount, 0),
    total_hours: lineItems.reduce((s, l) => s + l.quantity, 0),
    time_entry_ids: entries.map((e) => e.id),
    message:
      "Draft line items generated from time entries. Use invoices_create to create the invoice.",
  });
}

export async function handleEndOfDay(supabase: SupabaseClient) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString();

  // Stop running timer
  const { data: running } = await supabase
    .from("time_entries")
    .select("id, start_time")
    .eq("is_running", true)
    .single();

  let stoppedTimer = null;
  if (running) {
    const now = new Date();
    const durationMinutes = Math.round(
      (now.getTime() - new Date(running.start_time).getTime()) / 60_000,
    );
    await supabase.from("time_entries").update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    }).eq("id", running.id);
    stoppedTimer = { id: running.id, duration_minutes: durationMinutes };
  }

  const [{ data: todayEntries }, { data: completedTasks }] = await Promise.all([
    supabase.from("time_entries").select(
      "duration_minutes, description, is_billable, project:projects(name)",
    ).gte("start_time", todayStr),
    supabase.from("tasks").select("title, project:projects(name)").eq(
      "status",
      "done",
    ).gte("status_changed_at", todayStr),
  ]);

  const totalMinutes = (todayEntries ?? []).reduce(
    (s, e) => s + (e.duration_minutes ?? 0),
    0,
  );

  return toolResult({
    stopped_timer: stoppedTimer,
    hours_logged: Math.round(totalMinutes / 60 * 100) / 100,
    time_entries: (todayEntries ?? []).length,
    completed_tasks: (completedTasks ?? []).map((t) => ({
      title: t.title,
      project: (t.project as unknown as { name: string } | null)?.name ?? null,
    })),
  });
}

// --- Registration ---

export function registerWorkflowTools(server: McpServer) {
  server.registerTool("workflow_monthly_summary", {
    description:
      "Revenue, outstanding amount, hours logged, expenses, top clients — for a given month",
    inputSchema: monthlySummarySchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleMonthlySummary(supabase, params);
  });

  server.registerTool("workflow_client_health_report", {
    description:
      "Full picture of a client: invoices, payment score, contracts, hours, tasks",
    inputSchema: clientHealthSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientHealthReport(supabase, params);
  });

  server.registerTool("workflow_overdue_overview", {
    description:
      "All overdue invoices with aging, reminder stages, and suggested next actions",
    inputSchema: overdueOverviewSchema,
  }, async () => {
    const { supabase } = getRequestContext();
    return handleOverdueOverview(supabase);
  });

  server.registerTool("workflow_profitability_report", {
    description:
      "Revenue vs expenses for a project or time period, effective hourly rate",
    inputSchema: profitabilitySchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProfitabilityReport(supabase, params);
  });

  server.registerTool("workflow_new_project_setup", {
    description:
      "Creates project + optionally a draft contract from template — one call",
    inputSchema: newProjectSetupSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleNewProjectSetup(supabase, profile, params);
  });

  server.registerTool("workflow_invoice_from_time", {
    description: "Generate draft invoice line items from unbilled time entries",
    inputSchema: invoiceFromTimeSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoiceFromTime(supabase, params);
  });

  server.registerTool("workflow_end_of_day", {
    description:
      "Stop running timer, summarize today's hours and completed tasks",
    inputSchema: endOfDaySchema,
  }, async () => {
    const { supabase } = getRequestContext();
    return handleEndOfDay(supabase);
  });
}
