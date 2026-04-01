import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateProject, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const projectsListSchema = z.object({
  status: z.enum(["active", "completed", "archived"]).optional(),
  client_id: z.string().optional(),
});

const projectsGetSchema = z.object({ id: z.string() });

const projectsCreateSchema = z.object({
  name: z.string(),
  client_id: z.string().optional(),
  description: z.string().optional(),
  hourly_rate: z.number().optional(),
  rate_type: z.enum(["hourly", "fixed"]).optional().default("hourly"),
  budget: z.number().optional(),
});

const projectsUpdateSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  client_id: z.string().optional(),
  description: z.string().optional(),
  rate_type: z.enum(["hourly", "fixed"]).optional(),
  hourly_rate: z.number().optional(),
  budget: z.number().optional(),
  status: z.enum(["active", "completed", "archived"]).optional(),
});

const projectsDeleteSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleProjectsList(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsListSchema>,
) {
  let query = supabase.from("projects").select("*, client:clients(name)").order(
    "created_at",
    { ascending: false },
  );
  if (params.status) query = query.eq("status", params.status);
  if (params.client_id) query = query.eq("client_id", params.client_id);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleProjectsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsGetSchema>,
) {
  const [
    { data: project, error },
    { data: timeEntries },
    { data: tasks },
    { data: expenses },
  ] = await Promise.all([
    supabase.from("projects").select("*, client:clients(*)").eq("id", params.id)
      .single(),
    supabase.from("time_entries").select("id, duration_minutes, is_billable")
      .eq("project_id", params.id),
    supabase.from("tasks").select("id, status").eq("project_id", params.id),
    supabase.from("expenses").select("id, amount").eq("project_id", params.id),
  ]);

  if (error || !project) return toolError("not_found", "Project not found");

  const totalMinutes = (timeEntries ?? []).reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0,
  );
  const totalExpenses = (expenses ?? []).reduce(
    (sum, e) => sum + (e.amount ?? 0),
    0,
  );

  return toolResult({
    ...project,
    summary: {
      total_hours: Math.round((totalMinutes / 60) * 100) / 100,
      total_time_entries: timeEntries?.length ?? 0,
      total_tasks: tasks?.length ?? 0,
      tasks_done: (tasks ?? []).filter((t) => t.status === "done").length,
      total_expenses: totalExpenses,
    },
  });
}

export async function handleProjectsCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof projectsCreateSchema>,
) {
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");

  if (!canCreateProject(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "maxProjects");
    return tierLimitError("active projects", limit, count ?? 0);
  }

  const isHourly = (params.rate_type ?? "hourly") === "hourly";

  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: profile.id,
      name: params.name,
      client_id: params.client_id ?? null,
      description: params.description ?? null,
      rate_type: params.rate_type ?? "hourly",
      hourly_rate: isHourly ? (params.hourly_rate ?? null) : null,
      budget: isHourly ? null : (params.budget ?? null),
      status: "active",
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleProjectsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsUpdateSchema>,
) {
  const { id, ...updates } = params;

  if (updates.rate_type) {
    const isHourly = updates.rate_type === "hourly";
    (updates as Record<string, unknown>).hourly_rate = isHourly ? (updates.hourly_rate ?? null) : null;
    (updates as Record<string, unknown>).budget = isHourly ? null : (updates.budget ?? null);
  }

  const { data, error } = await supabase
    .from("projects")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error || !data) return toolError("not_found", "Project not found");
  return toolResult(data);
}

export async function handleProjectsDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsDeleteSchema>,
) {
  const [{ data: timeEntries }, { data: tasks }] = await Promise.all([
    supabase.from("time_entries").select("id").eq("project_id", params.id)
      .limit(1),
    supabase.from("tasks").select("id").eq("project_id", params.id).limit(1),
  ]);

  if (timeEntries?.length || tasks?.length) {
    const { data, error } = await supabase
      .from("projects")
      .update({ status: "archived" })
      .eq("id", params.id)
      .select()
      .single();
    if (error) return toolError("provider_error", error.message);
    return toolResult({
      ...data,
      message: "Project archived (has linked time entries or tasks)",
    });
  }

  const { error } = await supabase.from("projects").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

// --- Registration ---

export function registerProjectTools(server: McpServer) {
  server.registerTool("projects_list", {
    description: "List projects with filters (status, client)",
    inputSchema: projectsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsList(supabase, params);
  });

  server.registerTool("projects_get", {
    description: "Get a project with linked time, tasks, expenses summary",
    inputSchema: projectsGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsGet(supabase, params);
  });

  server.registerTool("projects_create", {
    description: "Create a project. rate_type: 'hourly' (provide hourly_rate, budget is ignored/null) or 'fixed' (provide budget, hourly_rate is ignored/null). Also accepts: name (required), client_id, description.",
    inputSchema: projectsCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleProjectsCreate(supabase, profile, params);
  });

  server.registerTool("projects_update", {
    description: "Update a project",
    inputSchema: projectsUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsUpdate(supabase, params);
  });

  server.registerTool("projects_delete", {
    description: "Archive or delete a project (archives if it has linked data)",
    inputSchema: projectsDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsDelete(supabase, params);
  });
}
