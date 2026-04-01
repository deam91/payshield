import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";
import type { Profile } from "@/types";

// --- Schemas ---

const tasksListSchema = z.object({
  project_id: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
});

const tasksGetSchema = z.object({ id: z.string() });

const tasksCreateSchema = z.object({
  project_id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional().default("todo"),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  due_date: z.string().optional(),
  estimated_hours: z.number().optional(),
});

const tasksUpdateSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  due_date: z.string().optional(),
  estimated_hours: z.number().optional(),
});

const tasksDeleteSchema = z.object({ id: z.string() });

const tasksStartTimerSchema = z.object({
  id: z.string().describe("Task ID"),
});

// --- Handlers ---

export async function handleTasksList(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksListSchema>,
) {
  let query = supabase.from("tasks").select("*, project:projects(name)").order(
    "created_at",
    { ascending: false },
  );
  if (params.project_id) query = query.eq("project_id", params.project_id);
  if (params.status) query = query.eq("status", params.status);
  if (params.priority) query = query.eq("priority", params.priority);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTasksGet(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksGetSchema>,
) {
  const { data, error } = await supabase.from("tasks").select(
    "*, project:projects(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Task not found");
  return toolResult(data);
}

export async function handleTasksCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof tasksCreateSchema>,
) {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: profile.id,
      project_id: params.project_id,
      title: params.title,
      description: params.description ?? null,
      status: params.status ?? "todo",
      priority: params.priority ?? "medium",
      due_date: params.due_date ?? null,
      estimated_hours: params.estimated_hours ?? null,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTasksUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksUpdateSchema>,
) {
  const { id, ...updates } = params;
  if (updates.status) {
    (updates as Record<string, unknown>).status_changed_at = new Date()
      .toISOString();
  }

  const { data, error } = await supabase.from("tasks").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Task not found");
  return toolResult(data);
}

export async function handleTasksDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksDeleteSchema>,
) {
  const { error } = await supabase.from("tasks").delete().eq("id", params.id);
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleTasksStartTimer(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof tasksStartTimerSchema>,
) {
  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("id, project_id")
    .eq("id", params.id)
    .single();

  if (taskError || !task) return toolError("not_found", "Task not found");

  // Stop any running timer first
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

  // Start new timer linked to task
  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      user_id: profile.id,
      project_id: task.project_id,
      task_id: task.id,
      start_time: new Date().toISOString(),
      is_running: true,
      is_billable: true,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

// --- Registration ---

export function registerTaskTools(server: McpServer) {
  server.registerTool("tasks_list", {
    description: "List tasks with filters (project_id, status, priority). Use projects_list first to find the project_id if you only know the client or project name.",
    inputSchema: tasksListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksList(supabase, params);
  });

  server.registerTool("tasks_get", {
    description: "Get a single task",
    inputSchema: tasksGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksGet(supabase, params);
  });

  server.registerTool("tasks_create", {
    description:
      "Create a task. Requires project_id (NOT client_id — tasks belong to projects, not clients directly). Also accepts: title (required), description, status (todo|in_progress|done, default: todo), priority (low|medium|high, default: medium), due_date, estimated_hours.",
    inputSchema: tasksCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleTasksCreate(supabase, profile, params);
  });

  server.registerTool("tasks_update", {
    description: "Update a task (including status changes)",
    inputSchema: tasksUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksUpdate(supabase, params);
  });

  server.registerTool("tasks_delete", {
    description: "Delete a task",
    inputSchema: tasksDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksDelete(supabase, params);
  });

  server.registerTool("tasks_start_timer", {
    description:
      "Start the timer from a task (links to time tracking, stops any running timer)",
    inputSchema: tasksStartTimerSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleTasksStartTimer(supabase, profile, params);
  });
}
