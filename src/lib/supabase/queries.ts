import type { PaymentScore } from "@/lib/payment-scores";
import { getClientPaymentScores } from "@/lib/payment-scores-server";
import type {
    Client,
    Contract,
    Expense,
    Invoice,
    Milestone,
    Profile,
    Project,
    Promotion,
    ReminderStage,
    ReminderStageRecord,
    SubscriptionTier,
    Task,
    TimeEntry,
} from "@/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { endOfWeek } from "date-fns";

// ---------------------------------------------------------------------------
// Flatten helpers - satellite data is joined then merged into the flat type
// ---------------------------------------------------------------------------

function flattenProfile(row: Record<string, unknown>): Profile {
  const { subscription_details, signing_credentials, ...rest } = row;
  const sd = (subscription_details as Record<string, unknown>) ?? {};
  const sc = (signing_credentials as Record<string, unknown>) ?? {};
  return { ...rest, ...sd, ...sc } as unknown as Profile;
}

function flattenInvoice(row: Record<string, unknown>): Invoice {
  const { invoice_metrics, ...rest } = row;
  const im = (invoice_metrics as Record<string, unknown>) ?? {};
  return { ...rest, ...im } as unknown as Invoice;
}

function flattenContract(row: Record<string, unknown>): Contract {
  const { contract_workflow, ...rest } = row;
  const cw = (contract_workflow as Record<string, unknown>) ?? {};
  return { ...rest, ...cw } as unknown as Contract;
}

// ---------------------------------------------------------------------------
// Invoices
// ---------------------------------------------------------------------------

/** All non-draft invoices with client join. Used by dashboard stat cards & activity feed. */
export async function fetchInvoicesWithClients(
  supabase: SupabaseClient
): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*), invoice_metrics(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => flattenInvoice(r as Record<string, unknown>));
}

/** Top N overdue invoices with client join, ordered by due_date ASC. */
export async function fetchOverdueInvoices(
  supabase: SupabaseClient,
  limit = 5
): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*), invoice_metrics(*)")
    .eq("status", "overdue")
    .order("due_date", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => flattenInvoice(r as Record<string, unknown>));
}

/** Single invoice with client join. */
export async function fetchInvoiceDetail(
  supabase: SupabaseClient,
  id: string
): Promise<Invoice> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*), contract:contracts(id, title), milestone:milestones(id, title), invoice_metrics(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return flattenInvoice(data as Record<string, unknown>);
}

/** All invoices for a specific client, ordered newest first. */
export async function fetchClientInvoices(
  supabase: SupabaseClient,
  clientId: string
): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Invoice[];
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------

/** All clients ordered newest first. */
export async function fetchClients(supabase: SupabaseClient): Promise<Client[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Client[];
}

/** Single client by id. */
export async function fetchClientDetail(
  supabase: SupabaseClient,
  id: string
): Promise<Client> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Client;
}

/** Payment scores map for given client ids. */
export async function fetchPaymentScores(
  supabase: SupabaseClient,
  clientIds: string[]
): Promise<Map<string, PaymentScore>> {
  return getClientPaymentScores(supabase, clientIds);
}

// ---------------------------------------------------------------------------
// Contracts
// ---------------------------------------------------------------------------

/** All contracts with client join, ordered newest first. */
export async function fetchContractsWithClients(
  supabase: SupabaseClient
): Promise<Contract[]> {
  const { data, error } = await supabase
    .from("contracts")
    .select("*, client:clients(*), contract_workflow(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => flattenContract(r as Record<string, unknown>));
}

/** Single contract with client join. */
export async function fetchContractDetail(
  supabase: SupabaseClient,
  id: string
): Promise<Contract> {
  const { data, error } = await supabase
    .from("contracts")
    .select("*, client:clients(*), contract_workflow(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return flattenContract(data as Record<string, unknown>);
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

/** Projects with client join, optionally filtered by status. "all" returns every project. */
export async function fetchProjects(
  supabase: SupabaseClient,
  status?: string
): Promise<Project[]> {
  const query = supabase
    .from("projects")
    .select("*, client:clients(*)")
    .order("created_at", { ascending: false });

  const { data, error } =
    status && status !== "all" ? await query.eq("status", status) : await query;

  if (error) throw error;
  return (data ?? []) as Project[];
}

/** Single project with client join. */
export async function fetchProjectDetail(
  supabase: SupabaseClient,
  id: string
): Promise<Project> {
  const { data, error } = await supabase
    .from("projects")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Project;
}

/** Total project count across all statuses (for tier limit checks). */
export async function fetchProjectCount(supabase: SupabaseClient): Promise<number> {
  const { count, error } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

/** All tasks with project join (id, name), ordered newest first. */
export async function fetchTasksWithProjects(
  supabase: SupabaseClient
): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*, project:projects(id, name)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Task[];
}

/** Single task with project join (id, name, hourly_rate). */
export async function fetchTaskDetail(
  supabase: SupabaseClient,
  id: string
): Promise<Task> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*, project:projects(id, name, hourly_rate)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Task;
}

/** All tasks for a specific project, ordered newest first. */
export async function fetchProjectTasks(
  supabase: SupabaseClient,
  projectId: string
): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Task[];
}

/** Minimal task summary (id, project_id, status) for all tasks. Used by projects page aggregation. */
export async function fetchAllTasksSummary(
  supabase: SupabaseClient
): Promise<Pick<Task, "id" | "project_id" | "status">[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("id, project_id, status");
  if (error) throw error;
  return (data ?? []) as Pick<Task, "id" | "project_id" | "status">[];
}

// ---------------------------------------------------------------------------
// Time Entries
// ---------------------------------------------------------------------------

/** Time entries for the current ISO week (Mon–Sun), simple fields only. */
export async function fetchWeeklyTimeEntries(
  supabase: SupabaseClient,
  weekStart: string
): Promise<TimeEntry[]> {
  const start = new Date(weekStart);
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .gte("start_time", start.toISOString())
    .lte("start_time", end.toISOString());
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

/** Time entries for the current ISO week including task join (id, title). Used by time page. */
export async function fetchWeeklyTimeEntriesWithTasks(
  supabase: SupabaseClient,
  weekStart: string
): Promise<TimeEntry[]> {
  const start = new Date(weekStart);
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const { data, error } = await supabase
    .from("time_entries")
    .select("*, task:tasks(id, title)")
    .gte("start_time", start.toISOString())
    .lte("start_time", end.toISOString())
    .order("start_time", { ascending: false });
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

/** Currently running time entry, if any. */
export async function fetchRunningTimeEntry(
  supabase: SupabaseClient
): Promise<TimeEntry | null> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .eq("is_running", true)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as TimeEntry) ?? null;
}

/** Recent time entries for a project (ordered newest first, limited). */
export async function fetchProjectTimeEntries(
  supabase: SupabaseClient,
  projectId: string,
  limit = 10
): Promise<TimeEntry[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .eq("project_id", projectId)
    .order("start_time", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

/** Time entries for a specific task (ordered newest first, limited). */
export async function fetchTaskTimeEntries(
  supabase: SupabaseClient,
  taskId: string,
  limit = 20
): Promise<TimeEntry[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .eq("task_id", taskId)
    .order("start_time", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

/** Total duration of all time entries for a project. */
export async function fetchProjectTotalTime(
  supabase: SupabaseClient,
  projectId: string
): Promise<Pick<TimeEntry, "duration_minutes">[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("duration_minutes")
    .eq("project_id", projectId);
  if (error) throw error;
  return (data ?? []) as Pick<TimeEntry, "duration_minutes">[];
}

/** Time entries for a project within the current ISO week (Mon–Sun). */
export async function fetchProjectWeeklyTime(
  supabase: SupabaseClient,
  projectId: string,
  weekStart: string
): Promise<Pick<TimeEntry, "duration_minutes">[]> {
  const start = new Date(weekStart);
  const end = endOfWeek(start, { weekStartsOn: 1 });
  const { data, error } = await supabase
    .from("time_entries")
    .select("duration_minutes")
    .eq("project_id", projectId)
    .gte("start_time", start.toISOString())
    .lte("start_time", end.toISOString());
  if (error) throw error;
  return (data ?? []) as Pick<TimeEntry, "duration_minutes">[];
}

/** Minimal time entry summary (project_id, duration_minutes) for all entries. Used by projects page. */
export async function fetchAllTimeEntriesSummary(
  supabase: SupabaseClient
): Promise<Pick<TimeEntry, "project_id" | "duration_minutes">[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("project_id, duration_minutes");
  if (error) throw error;
  return (data ?? []) as Pick<TimeEntry, "project_id" | "duration_minutes">[];
}

// ---------------------------------------------------------------------------
// Reminder Stages
// ---------------------------------------------------------------------------

/** All sent reminder stages (sent_at not null), ordered by stage_number DESC. */
export async function fetchSentReminderStages(
  supabase: SupabaseClient
): Promise<{ invoice_id: string; stage: ReminderStage }[]> {
  const { data, error } = await supabase
    .from("reminder_stages")
    .select("invoice_id, stage")
    .not("sent_at", "is", null)
    .order("stage_number", { ascending: false });
  if (error) throw error;
  return (data ?? []) as { invoice_id: string; stage: ReminderStage }[];
}

/** All pending (unsent, not paused, not skipped) reminder stages, ordered by stage_number ASC. */
export async function fetchPendingReminderStages(
  supabase: SupabaseClient
): Promise<{ invoice_id: string; stage: ReminderStage; scheduled_for: string }[]> {
  const { data, error } = await supabase
    .from("reminder_stages")
    .select("invoice_id, stage, scheduled_for")
    .is("sent_at", null)
    .eq("is_paused", false)
    .eq("is_skipped", false)
    .order("stage_number", { ascending: true });
  if (error) throw error;
  return (data ?? []) as {
    invoice_id: string;
    stage: ReminderStage;
    scheduled_for: string;
  }[];
}

/** All reminder stages for a specific invoice, ordered by stage_number ASC. */
export async function fetchInvoiceReminderStages(
  supabase: SupabaseClient,
  invoiceId: string
): Promise<ReminderStageRecord[]> {
  const { data, error } = await supabase
    .from("reminder_stages")
    .select("*")
    .eq("invoice_id", invoiceId)
    .order("stage_number");
  if (error) throw error;
  return (data ?? []) as ReminderStageRecord[];
}

// ---------------------------------------------------------------------------
// Contracts by client (for invoice linking)
// ---------------------------------------------------------------------------

export async function fetchContractsByClient(
  supabase: SupabaseClient,
  clientId: string
): Promise<Contract[]> {
  const { data, error } = await supabase
    .from("contracts")
    .select("*, contract_workflow!inner(status)")
    .eq("client_id", clientId)
    .in("contract_workflow.status", ["active", "signed_by_both", "signed_by_client", "sent"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Contract[];
}

// ---------------------------------------------------------------------------
// Milestones by contract (excluding already-invoiced)
// ---------------------------------------------------------------------------

export async function fetchAvailableMilestones(
  supabase: SupabaseClient,
  contractId: string
): Promise<Milestone[]> {
  // Get milestones for this contract
  const { data: milestones, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("contract_id", contractId)
    .order("display_order");
  if (error) throw error;

  // Get milestone IDs already linked to invoices
  const { data: linked } = await supabase
    .from("invoices")
    .select("milestone_id")
    .eq("contract_id", contractId)
    .not("milestone_id", "is", null);

  const linkedIds = new Set((linked ?? []).map((r) => r.milestone_id));
  return ((milestones ?? []) as Milestone[]).filter((m) => !linkedIds.has(m.id));
}

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

/** All expenses ordered by date DESC. */
export async function fetchExpenses(supabase: SupabaseClient): Promise<Expense[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Expense[];
}

/** Recent expenses for a project (ordered by date DESC, limited). */
export async function fetchProjectExpenses(
  supabase: SupabaseClient,
  projectId: string,
  limit = 10
): Promise<Expense[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("project_id", projectId)
    .order("date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Expense[];
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

/** Current user's profile by user id. */
export async function fetchCurrentProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*, subscription_details(*), signing_credentials(*)")
    .eq("id", userId)
    .single();
  if (error) throw error;
  if (!data) return null;
  return flattenProfile(data as Record<string, unknown>);
}

/** Count of tasks that are not done (todo + in_progress). Used by sidebar badge. */
export async function fetchPendingTasksCount(
  supabase: SupabaseClient
): Promise<number> {
  const { count, error } = await supabase
    .from("tasks")
    .select("*", { count: "exact", head: true })
    .neq("status", "done");
  if (error) throw error;
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Convenience queries used by specific pages
// ---------------------------------------------------------------------------

/** Active projects ordered by name. Used by time page and timer widget. */
export async function fetchActiveProjects(
  supabase: SupabaseClient
): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("status", "active")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Project[];
}

/** All projects ordered by name. Used by tasks page. */
export async function fetchAllProjects(
  supabase: SupabaseClient
): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Project[];
}

/** All client names (id, name) ordered by name. Used by time page quick-create. */
export async function fetchAllClientNames(
  supabase: SupabaseClient
): Promise<Pick<Client, "id" | "name">[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("id, name")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Pick<Client, "id" | "name">[];
}

/** All project names (id, name) ordered by name. Used by task detail page. */
export async function fetchProjectNames(
  supabase: SupabaseClient
): Promise<Pick<Project, "id" | "name">[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("id, name")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Pick<Project, "id" | "name">[];
}

// ---------------------------------------------------------------------------
// Promotions
// ---------------------------------------------------------------------------

/**
 * Returns the active promotion if the user has not dismissed it, otherwise null.
 * Checks active=true promotion first, then checks if user already dismissed it.
 */
export async function fetchActivePromotion(
  supabase: SupabaseClient,
  userId: string
): Promise<Promotion | null> {
  const { data: promotion } = await supabase
    .from("promotions")
    .select("*")
    .eq("active", true)
    .maybeSingle();

  if (!promotion) return null;

  const { data: dismissal } = await supabase
    .from("promotion_dismissals")
    .select("promotion_id")
    .eq("user_id", userId)
    .eq("promotion_id", promotion.id)
    .maybeSingle();

  return dismissal ? null : (promotion as Promotion);
}

/** Records that a user dismissed a promotion. Idempotent - safe to call multiple times. */
export async function dismissPromotion(
  supabase: SupabaseClient,
  userId: string,
  promotionId: string
): Promise<void> {
  const { error } = await supabase
    .from("promotion_dismissals")
    .upsert({ user_id: userId, promotion_id: promotionId });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Usage counts (free-tier meter)
// ---------------------------------------------------------------------------

export async function fetchUserTier(
  supabase: SupabaseClient
): Promise<SubscriptionTier> {
  const { data } = await supabase
    .from("subscription_details")
    .select("subscription_tier")
    .single();
  return (data?.subscription_tier as SubscriptionTier) ?? "free";
}

export interface UsageCounts {
  invoices: number;
  contracts: number;
  expenses: number;
  projects: number;
}

export async function fetchUsageCounts(
  supabase: SupabaseClient
): Promise<UsageCounts> {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthIso = monthStart.toISOString();

  const [invoices, contracts, expenses, projects] = await Promise.all([
    supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .gte("created_at", monthIso),
    supabase
      .from("contracts")
      .select("id", { count: "exact", head: true })
      .gte("created_at", monthIso),
    supabase
      .from("expenses")
      .select("id", { count: "exact", head: true })
      .gte("created_at", monthIso),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true }),
  ]);

  return {
    invoices: invoices.count ?? 0,
    contracts: contracts.count ?? 0,
    expenses: expenses.count ?? 0,
    projects: projects.count ?? 0,
  };
}
