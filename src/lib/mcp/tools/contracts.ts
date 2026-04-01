import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateContract, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const contractsListSchema = z.object({
  status: z.enum([
    "draft",
    "sent",
    "signing_pending",
    "signed_by_client",
    "signed_by_both",
    "active",
    "completed",
  ]).optional(),
  client_id: z.string().optional(),
  template: z.string().optional(),
});

const contractsGetSchema = z.object({ id: z.string() });

const contractsCreateSchema = z.object({
  title: z.string(),
  client_id: z.string().optional(),
  template_used: z.string().optional(),
  content_md: z.string().describe("Contract content in markdown"),
  notes: z.string().optional(),
});

const contractsUpdateSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  content_md: z.string().optional(),
  notes: z.string().optional(),
});

const contractsDeleteSchema = z.object({ id: z.string() });
const contractsSendSchema = z.object({ id: z.string() });
const contractsSendForSigningSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleContractsList(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsListSchema>,
) {
  let query = supabase.from("contracts").select(
    "*, client:clients(name, email)",
  ).order("created_at", { ascending: false });
  if (params.status) query = query.eq("status", params.status);
  if (params.client_id) query = query.eq("client_id", params.client_id);
  if (params.template) query = query.eq("template_used", params.template);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleContractsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsGetSchema>,
) {
  const { data, error } = await supabase.from("contracts").select(
    "*, client:clients(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Contract not found");
  return toolResult(data);
}

export async function handleContractsCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof contractsCreateSchema>,
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString();
  const { count } = await supabase
    .from("contracts")
    .select("id", { count: "exact", head: true })
    .gte("created_at", monthStart);

  if (!canCreateContract(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "contractsPerMonth");
    return tierLimitError("contracts per month", limit, count ?? 0);
  }

  const { data, error } = await supabase
    .from("contracts")
    .insert({ ...params, user_id: profile.id, status: "draft" })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleContractsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data: existing } = await supabase.from("contracts").select("status")
    .eq("id", id).single();
  if (!existing) return toolError("not_found", "Contract not found");
  if (existing.status !== "draft") {
    return toolError("invalid_state", "Can only update draft contracts");
  }

  const { data, error } = await supabase.from("contracts").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Contract not found");
  return toolResult(data);
}

export async function handleContractsDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsDeleteSchema>,
) {
  const { data: contract } = await supabase.from("contracts").select("status")
    .eq("id", params.id).single();
  if (!contract) return toolError("not_found", "Contract not found");
  if (contract.status !== "draft") {
    return toolError("invalid_state", "Can only delete draft contracts");
  }

  const { error } = await supabase.from("contracts").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleContractsSend(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsSendSchema>,
) {
  const { data: contract } = await supabase.from("contracts").select(
    "status, client_id",
  ).eq("id", params.id).single();
  if (!contract) return toolError("not_found", "Contract not found");
  if (!contract.client_id) {
    return toolError("validation_error", "Contract has no client assigned");
  }

  const { data, error } = await supabase
    .from("contracts")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleContractsSendForSigning(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof contractsSendForSigningSchema>,
) {
  if (!profile.signing_provider) {
    return toolError(
      "validation_error",
      "No signing provider configured. Set up DocuSign or Dropbox Sign in Settings.",
    );
  }

  if (profile.subscription_tier === "free") {
    return tierLimitError("e-signature integrations", 0, 0);
  }

  const { data: contract } = await supabase.from("contracts").select("*").eq(
    "id",
    params.id,
  ).single();
  if (!contract) return toolError("not_found", "Contract not found");

  const { data, error } = await supabase
    .from("contracts")
    .update({
      status: "signing_pending",
      signing_provider: profile.signing_provider,
    })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult({
    ...data,
    message: `Contract queued for ${profile.signing_provider} signing`,
  });
}

// --- Registration ---

export function registerContractTools(server: McpServer) {
  server.registerTool("contracts_list", {
    description: "List contracts with filters (status, client, template)",
    inputSchema: contractsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsList(supabase, params);
  });

  server.registerTool("contracts_get", {
    description: "Get a contract with signing status",
    inputSchema: contractsGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsGet(supabase, params);
  });

  server.registerTool("contracts_create", {
    description:
      "Create a contract from a template (5 templates available: service_agreement, project_based, retainer, nda, subcontractor)",
    inputSchema: contractsCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleContractsCreate(supabase, profile, params);
  });

  server.registerTool("contracts_update", {
    description: "Update a draft contract",
    inputSchema: contractsUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsUpdate(supabase, params);
  });

  server.registerTool("contracts_delete", {
    description: "Delete a draft contract",
    inputSchema: contractsDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsDelete(supabase, params);
  });

  server.registerTool("contracts_send", {
    description: "Send contract for manual signing via email",
    inputSchema: contractsSendSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsSend(supabase, params);
  });

  server.registerTool("contracts_send_for_signing", {
    description: "Send to DocuSign/Dropbox Sign for e-signature (Pro only)",
    inputSchema: contractsSendForSigningSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleContractsSendForSigning(supabase, profile, params);
  });
}
