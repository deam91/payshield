import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolResult, toolError } from "../errors";
import type { Profile } from "@/types";

// --- Schemas ---

const clientsListSchema = z.object({
  search: z.string().optional().describe("Search by name, email, or company"),
});

const clientsGetSchema = z.object({
  id: z.string().describe("Client ID"),
});

const clientsCreateSchema = z.object({
  name: z.string().describe("Client name"),
  email: z.string().email().describe("Client email"),
  company: z.string().optional().describe("Company name"),
  phone: z.string().optional().describe("Phone number"),
  address_line1: z.string().optional().describe("Address line 1"),
  address_line2: z.string().optional().describe("Address line 2"),
  country: z.string().optional().describe("Country"),
  notes: z.string().optional().describe("Notes"),
});

const clientsUpdateSchema = z.object({
  id: z.string().describe("Client ID"),
  name: z.string().optional().describe("Client name"),
  email: z.string().email().optional().describe("Client email"),
  company: z.string().optional().describe("Company name"),
  phone: z.string().optional().describe("Phone number"),
  address_line1: z.string().optional().describe("Address line 1"),
  address_line2: z.string().optional().describe("Address line 2"),
  country: z.string().optional().describe("Country"),
  notes: z.string().optional().describe("Notes"),
});

const clientsDeleteSchema = z.object({
  id: z.string().describe("Client ID"),
});

const clientsPaymentScoreSchema = z.object({
  client_id: z.string().describe("Client ID"),
});

// --- Handlers ---

export async function handleClientsList(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsListSchema>
) {
  let query = supabase.from("clients").select("*").order("created_at", { ascending: false });
  if (params.search) {
    const pattern = `%${params.search}%`;
    query = query.or(`name.ilike.${pattern},email.ilike.${pattern},company.ilike.${pattern}`);
  }
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleClientsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsGetSchema>
) {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", params.id)
    .single();
  if (error || !data) return toolError("not_found", "Client not found");
  return toolResult(data);
}

export async function handleClientsCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof clientsCreateSchema>
) {
  const { data, error } = await supabase
    .from("clients")
    .insert({ ...params, user_id: profile.id })
    .select()
    .single();
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleClientsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsUpdateSchema>
) {
  const { id, ...updates } = params;
  const { data, error } = await supabase
    .from("clients")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error || !data) return toolError("not_found", "Client not found");
  return toolResult(data);
}

export async function handleClientsDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsDeleteSchema>
) {
  const [{ data: invoices }, { data: contracts }] = await Promise.all([
    supabase.from("invoices").select("id").eq("client_id", params.id).limit(1),
    supabase.from("contracts").select("id").eq("client_id", params.id).limit(1),
  ]);

  if (invoices?.length || contracts?.length) {
    return toolError("dependency_conflict", "Cannot delete client with active invoices or contracts");
  }

  const { error } = await supabase.from("clients").delete().eq("id", params.id);
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleClientsPaymentScore(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsPaymentScoreSchema>
) {
  const { data: invoices, error } = await supabase
    .from("invoices")
    .select("id, status, amount, due_date, paid_date")
    .eq("client_id", params.client_id);

  if (error) return toolError("provider_error", error.message);

  const all = invoices ?? [];
  const paid = all.filter((i) => i.status === "paid");
  const overdue = all.filter((i) => i.status === "overdue");
  const totalAmount = all.reduce((sum, i) => sum + (i.amount ?? 0), 0);
  const paidAmount = paid.reduce((sum, i) => sum + (i.amount ?? 0), 0);

  return toolResult({
    client_id: params.client_id,
    total_invoices: all.length,
    paid_count: paid.length,
    overdue_count: overdue.length,
    total_amount: totalAmount,
    paid_amount: paidAmount,
    payment_rate: all.length > 0 ? Math.round((paid.length / all.length) * 100) : 100,
  });
}

// --- Registration ---

export function registerClientTools(server: McpServer) {
  server.registerTool("clients_list", {
    description: "List all clients with optional filters (search, payment score)",
    inputSchema: clientsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsList(supabase, params);
  });

  server.registerTool("clients_get", {
    description: "Get a single client with full details",
    inputSchema: clientsGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsGet(supabase, params);
  });

  server.registerTool("clients_create", {
    description: "Create a new client",
    inputSchema: clientsCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleClientsCreate(supabase, profile, params);
  });

  server.registerTool("clients_update", {
    description: "Update client info",
    inputSchema: clientsUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsUpdate(supabase, params);
  });

  server.registerTool("clients_delete", {
    description: "Delete a client (fails if they have active invoices/contracts)",
    inputSchema: clientsDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsDelete(supabase, params);
  });

  server.registerTool("clients_payment_score", {
    description: "Get a client's payment score breakdown",
    inputSchema: clientsPaymentScoreSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsPaymentScore(supabase, params);
  });
}
