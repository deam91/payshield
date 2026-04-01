import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateProject, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const timeListSchema = z.object({
  project_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  is_billable: z.boolean().optional(),
});

const timeGetSchema = z.object({ id: z.string() });

const timeCreateSchema = z.object({
  project_id: z.string(),
  task_id: z.string().optional(),
  description: z.string().optional(),
  start_time: z.string().describe("ISO datetime"),
  end_time: z.string().describe("ISO datetime"),
  is_billable: z.boolean().optional().default(true),
});

const timeUpdateSchema = z.object({
  id: z.string(),
  description: z.string().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  is_billable: z.boolean().optional(),
});

const timeDeleteSchema = z.object({ id: z.string() });

const timeStartTimerSchema = z.object({
  project_id: z.string(),
  task_id: z.string().optional(),
  description: z.string().optional(),
});

// --- Handlers ---

export async function handleTimeList(
  supabase: SupabaseClient,
  params: z.infer<typeof timeListSchema>,
) {
  let query = supabase.from("time_entries").select("*, project:projects(name)")
    .order("start_time", { ascending: false });
  if (params.project_id) query = query.eq("project_id", params.project_id);
  if (params.date_from) query = query.gte("start_time", params.date_from);
  if (params.date_to) query = query.lte("start_time", params.date_to);
  if (params.is_billable !== undefined) {
    query = query.eq("is_billable", params.is_billable);
  }
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTimeGet(
  supabase: SupabaseClient,
  params: z.infer<typeof timeGetSchema>,
) {
  const { data, error } = await supabase.from("time_entries").select(
    "*, project:projects(*), task:tasks(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Time entry not found");
  return toolResult(data);
}

export async function handleTimeCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof timeCreateSchema>,
) {
  const start = new Date(params.start_time);
  const end = new Date(params.end_time);
  const durationMinutes = Math.round(
    (end.getTime() - start.getTime()) / 60_000,
  );

  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      user_id: profile.id,
      project_id: params.project_id,
      task_id: params.task_id ?? null,
      description: params.description ?? null,
      start_time: params.start_time,
      end_time: params.end_time,
      duration_minutes: durationMinutes,
      is_running: false,
      is_billable: params.is_billable ?? true,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTimeUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof timeUpdateSchema>,
) {
  const { id, ...updates } = params;
  if (updates.start_time && updates.end_time) {
    const start = new Date(updates.start_time);
    const end = new Date(updates.end_time);
    (updates as Record<string, unknown>).duration_minutes = Math.round(
      (end.getTime() - start.getTime()) / 60_000,
    );
  }

  const { data, error } = await supabase.from("time_entries").update(updates)
    .eq("id", id).select().single();
  if (error || !data) return toolError("not_found", "Time entry not found");
  return toolResult(data);
}

export async function handleTimeDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof timeDeleteSchema>,
) {
  const { error } = await supabase.from("time_entries").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleTimeStartTimer(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof timeStartTimerSchema>,
) {
  // Check project limit for free tier
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });

  if (!canCreateProject(profile.subscription_tier, count ?? 0)) {
    // Check if this project is already one of their tracked projects
    const { data: existing } = await supabase
      .from("time_entries")
      .select("id")
      .eq("project_id", params.project_id)
      .limit(1);

    if (!existing?.length) {
      const limit = getLimit(profile.subscription_tier, "maxProjects");
      return tierLimitError("projects", limit, count ?? 0);
    }
  }

  // Stop any currently running timer first
  const { data: running } = await supabase
    .from("time_entries")
    .select("id, start_time")
    .eq("is_running", true)
    .single();

  if (running) {
    const now = new Date();
    const start = new Date(running.start_time);
    const durationMinutes = Math.round(
      (now.getTime() - start.getTime()) / 60_000,
    );
    await supabase.from("time_entries").update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    }).eq("id", running.id);
  }

  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      user_id: profile.id,
      project_id: params.project_id,
      task_id: params.task_id ?? null,
      description: params.description ?? null,
      start_time: new Date().toISOString(),
      is_running: true,
      is_billable: true,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTimeStopTimer(supabase: SupabaseClient) {
  const { data: running, error: findError } = await supabase
    .from("time_entries")
    .select("*")
    .eq("is_running", true)
    .single();

  if (findError || !running) {
    return toolError("invalid_state", "No timer is currently running");
  }

  const now = new Date();
  const start = new Date(running.start_time);
  const durationMinutes = Math.round(
    (now.getTime() - start.getTime()) / 60_000,
  );

  const { data, error } = await supabase
    .from("time_entries")
    .update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    })
    .eq("id", running.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

// --- Registration ---

export function registerTimeTools(server: McpServer) {
  server.registerTool("time_list", {
    description:
      "List time entries with filters (project, date range, billable)",
    inputSchema: timeListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeList(supabase, params);
  });

  server.registerTool("time_get", {
    description: "Get a single time entry",
    inputSchema: timeGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeGet(supabase, params);
  });

  server.registerTool("time_create", {
    description: "Log a manual time entry",
    inputSchema: timeCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleTimeCreate(supabase, profile, params);
  });

  server.registerTool("time_update", {
    description: "Update a time entry",
    inputSchema: timeUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeUpdate(supabase, params);
  });

  server.registerTool("time_delete", {
    description: "Delete a time entry",
    inputSchema: timeDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeDelete(supabase, params);
  });

  server.registerTool("time_start_timer", {
    description:
      "Start the running timer on a project (stops any existing timer first)",
    inputSchema: timeStartTimerSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleTimeStartTimer(supabase, profile, params);
  });

  server.registerTool("time_stop_timer", {
    description: "Stop the running timer and record duration",
    inputSchema: z.object({}),
  }, async () => {
    const { supabase } = getRequestContext();
    return handleTimeStopTimer(supabase);
  });
}
