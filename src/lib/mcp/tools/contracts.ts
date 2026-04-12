import { generateContractPdf } from "@/lib/pdf/contract-pdf";
import { storePdf } from "@/lib/pdf/storage";
import { sendEmail } from "@/lib/resend";
import { canCreateContract, getLimit } from "@/lib/tier-limits";
import type { Client, Contract, Profile } from "@/types";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";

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
    "*, client:clients(name, email), contract_workflow(*)",
  ).order("created_at", { ascending: false });
  if (params.client_id) query = query.eq("client_id", params.client_id);
  if (params.template) query = query.eq("template_used", params.template);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  const flat = (data ?? []).map((r: Record<string, unknown>) => {
    const { contract_workflow, ...rest } = r;
    return { ...rest, ...((contract_workflow as Record<string, unknown>) ?? {}) };
  });
  if (params.status) {
    const filtered = flat.filter((c) => (c as Record<string, unknown>).status === params.status);
    return toolResult(filtered);
  }
  return toolResult(flat);
}

export async function handleContractsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsGetSchema>,
) {
  const { data, error } = await supabase.from("contracts").select(
    "*, client:clients(*), contract_workflow(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Contract not found");
  const { contract_workflow, ...rest } = data as Record<string, unknown>;
  const flat = { ...rest, ...((contract_workflow as Record<string, unknown>) ?? {}) };
  return toolResult(flat);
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
    .insert({ ...params, user_id: profile.id })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);

  // Generate and store PDF immediately - mirrors frontend behaviour so contracts_send
  // can attach it to the email without hitting the "PDF not generated yet" error.
  try {
    const pdfBuffer = generateContractPdf(data as Contract);
    const pdfUrl = await storePdf(supabase, profile.id, "contracts", data.id, pdfBuffer);
    await supabase.from("contracts").update({ pdf_url: pdfUrl }).eq("id", data.id);
    return toolResult({ ...data, pdf_url: pdfUrl });
  } catch {
    // Non-fatal - contract is created, PDF can be regenerated via the UI
    return toolResult(data);
  }
}

export async function handleContractsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data: existing } = await supabase.from("contract_workflow").select("status")
    .eq("contract_id", id).single();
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
  const { data: workflow } = await supabase.from("contract_workflow").select("status")
    .eq("contract_id", params.id).single();
  if (!workflow) return toolError("not_found", "Contract not found");
  if (workflow.status !== "draft") {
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
  profile: Profile,
  params: z.infer<typeof contractsSendSchema>,
) {
  const { data: contract } = await supabase
    .from("contracts")
    .select("*, client:clients(*)")
    .eq("id", params.id)
    .single();

  if (!contract) return toolError("not_found", "Contract not found");

  const typed = contract as Contract & { client: Client | null };

  if (!typed.client) {
    return toolError("validation_error", "Contract has no client assigned");
  }
  if (!typed.pdf_url) {
    return toolError(
      "validation_error",
      "PDF not generated yet. Generate the PDF from the frontend before sending.",
    );
  }

  // Download PDF from storage (pdf_url is a storage path)
  let pdfBuffer: Buffer;
  try {
    const { data: pdfBlob, error: dlErr } = await supabase.storage
      .from("pdfs")
      .download(typed.pdf_url);
    if (dlErr || !pdfBlob) throw new Error(dlErr?.message ?? "Download failed");
    pdfBuffer = Buffer.from(await pdfBlob.arrayBuffer());
  } catch {
    return toolError("provider_error", "Failed to download contract PDF from storage");
  }

  const businessName = profile.business_name ?? "My Business";
  const safeName = typed.title
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .toLowerCase();

  try {
    await sendEmail({
      to: typed.client.email,
      subject: `Contract: ${typed.title} from ${businessName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a1a1a;">Contract from ${businessName}</h2>
          <p>Hi ${typed.client.name},</p>
          <p>Please review the attached contract: <strong>${typed.title}</strong></p>
          <p>If you have any questions, feel free to reach out.</p>
          <br/>
          <p>Best regards,<br/>${businessName}</p>
        </div>
      `,
      attachments: [{ filename: `${safeName}.pdf`, content: pdfBuffer }],
    });
  } catch (err) {
    return toolError("provider_error", err instanceof Error ? err.message : "Failed to send email");
  }

  // Use admin-level supabase for contract_workflow writes (no user UPDATE RLS policy)
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { error: wfErr } = await admin
    .from("contract_workflow")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("contract_id", params.id)
    .eq("user_id", profile.id);

  if (wfErr) return toolError("provider_error", wfErr.message);

  // Re-fetch the contract with workflow for the response
  const { data: updated } = await supabase.from("contracts").select("*, contract_workflow(*)").eq("id", params.id).single();
  if (!updated) return toolResult({ sent: true, id: params.id });
  const { contract_workflow: cw, ...crest } = updated as Record<string, unknown>;
  return toolResult({ ...crest, ...((cw as Record<string, unknown>) ?? {}) });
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

  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { error: wfErr } = await admin
    .from("contract_workflow")
    .update({ status: "signing_pending" })
    .eq("contract_id", params.id)
    .eq("user_id", profile.id);

  if (wfErr) return toolError("provider_error", wfErr.message);

  const { data: updated } = await supabase.from("contracts").select("*, contract_workflow(*)").eq("id", params.id).single();
  const flat = updated ? (() => { const { contract_workflow: cw, ...r } = updated as Record<string, unknown>; return { ...r, ...((cw as Record<string, unknown>) ?? {}) }; })() : {};
  return toolResult({
    ...flat,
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
    description: "Send contract via email with PDF attachment to the client. Contract must have a generated PDF (pdf_url). Updates status to sent.",
    inputSchema: contractsSendSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleContractsSend(supabase, profile, params);
  });

  server.registerTool("contracts_send_for_signing", {
    description: "Send to DocuSign/Dropbox Sign for e-signature (Pro only)",
    inputSchema: contractsSendForSigningSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleContractsSendForSigning(supabase, profile, params);
  });
}
