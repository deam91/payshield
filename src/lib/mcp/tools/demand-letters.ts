import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";
import type { Profile } from "@/types";

// --- Schemas ---

const demandLettersListSchema = z.object({
  invoice_id: z.string().describe("Invoice ID to list demand letters for"),
});

const demandLettersCreateSchema = z.object({
  invoice_id: z.string(),
  template: z.enum([
    "standard",
    "firm",
    "final_notice",
    "contractor",
    "international",
  ]).optional().default("standard"),
});

const demandLettersGetPdfSchema = z.object({
  id: z.string().describe("Demand letter ID"),
});

// --- Handlers ---

export async function handleDemandLettersList(
  supabase: SupabaseClient,
  params: z.infer<typeof demandLettersListSchema>,
) {
  const { data, error } = await supabase
    .from("demand_letters")
    .select("*")
    .eq("invoice_id", params.invoice_id)
    .order("created_at", { ascending: false });

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleDemandLettersCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof demandLettersCreateSchema>,
) {
  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", params.invoice_id)
    .single();

  if (!invoice) return toolError("not_found", "Invoice not found");

  const { data, error } = await supabase
    .from("demand_letters")
    .insert({
      user_id: profile.id,
      invoice_id: params.invoice_id,
      template_used: params.template ?? "standard",
      content_html:
        `<p>Demand letter for invoice ${invoice.invoice_number} — template: ${params.template}</p>`,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleDemandLettersGetPdf(
  supabase: SupabaseClient,
  params: z.infer<typeof demandLettersGetPdfSchema>,
) {
  const { data, error } = await supabase
    .from("demand_letters")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !data) return toolError("not_found", "Demand letter not found");
  return toolResult({
    id: data.id,
    content_html: data.content_html,
    template_used: data.template_used,
  });
}

// --- Registration ---

export function registerDemandLetterTools(server: McpServer) {
  server.registerTool("demand_letters_list", {
    description: "List demand letters for an invoice",
    inputSchema: demandLettersListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleDemandLettersList(supabase, params);
  });

  server.registerTool("demand_letters_create", {
    description:
      "Generate a demand letter from a template (standard, firm, final_notice, contractor, international)",
    inputSchema: demandLettersCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleDemandLettersCreate(supabase, profile, params);
  });

  server.registerTool("demand_letters_get_pdf", {
    description: "Get the content for a demand letter",
    inputSchema: demandLettersGetPdfSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleDemandLettersGetPdf(supabase, params);
  });
}
