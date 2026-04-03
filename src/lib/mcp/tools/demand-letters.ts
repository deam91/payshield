import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";
import { fillTemplate } from "@/lib/demand-letters/templates";
import { generateDemandLetterPdf } from "@/lib/demand-letters/pdf";
import { sendEmail } from "@/lib/resend";
import { formatCurrency, formatDate, daysOverdue } from "@/lib/utils";
import type { Invoice, Profile, Client } from "@/types";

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

const demandLettersSendEmailSchema = z.object({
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
  const [{ data: invoice }, { data: metrics }] = await Promise.all([
    supabase.from("invoices").select("*, client:clients(*)").eq("id", params.invoice_id).single(),
    supabase.from("invoice_metrics").select("late_fee_amount").eq("invoice_id", params.invoice_id).single(),
  ]);

  if (!invoice) return toolError("not_found", "Invoice not found");

  const inv = invoice as Invoice & { client: Client | undefined };
  const lateFeeAmount = (metrics?.late_fee_amount as number) ?? 0;
  const client = inv.client;
  const overdue = daysOverdue(inv.due_date);

  const variables = {
    client_name: client?.name ?? "Client",
    client_company: client?.company ?? "",
    amount: formatCurrency(inv.amount - lateFeeAmount, inv.currency),
    currency: inv.currency,
    invoice_number: inv.invoice_number,
    due_date: formatDate(inv.due_date),
    days_overdue: String(overdue),
    freelancer_name: profile.display_name ?? "Freelancer",
    freelancer_business: profile.business_name ?? "",
    service_description:
      inv.line_items.map((li) => li.description).filter(Boolean).join(", ") ||
      "Professional services",
    late_fee_amount: lateFeeAmount
      ? formatCurrency(lateFeeAmount, inv.currency)
      : "",
    total_with_fees: formatCurrency(inv.amount, inv.currency),
    date: formatDate(new Date().toISOString()),
  };

  const contentHtml = fillTemplate(params.template ?? "standard", variables);

  const { data, error } = await supabase
    .from("demand_letters")
    .insert({
      user_id: profile.id,
      invoice_id: params.invoice_id,
      template_used: params.template ?? "standard",
      content_html: contentHtml,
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

export async function handleDemandLettersSendEmail(
  supabase: SupabaseClient,
  params: z.infer<typeof demandLettersSendEmailSchema>,
) {
  const { data: letter, error: letterError } = await supabase
    .from("demand_letters")
    .select("*, invoice:invoices(invoice_number, client:clients(email, name))")
    .eq("id", params.id)
    .single();

  if (letterError || !letter) return toolError("not_found", "Demand letter not found");

  const invoice = letter.invoice as { invoice_number: string; client: { email: string; name: string } | null } | null;
  const clientEmail = invoice?.client?.email;

  if (!clientEmail) return toolError("validation_error", "Invoice has no client email");

  const pdfBuffer = Buffer.from(generateDemandLetterPdf(letter.content_html));

  try {
    await sendEmail({
      to: clientEmail,
      subject: `Demand for Payment — Invoice ${invoice?.invoice_number}`,
      html: letter.content_html,
      attachments: [
        {
          filename: `demand-letter-${invoice?.invoice_number}.pdf`,
          content: pdfBuffer,
        },
      ],
    });
  } catch (err) {
    return toolError("provider_error", err instanceof Error ? err.message : "Failed to send email");
  }

  const { data, error } = await supabase
    .from("demand_letters")
    .update({ sent_via: "email", sent_at: new Date().toISOString() })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult({ ...data, sent_to: clientEmail });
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

  server.registerTool("demand_letters_send_email", {
    description:
      "Send a demand letter via email with a PDF attachment to the client. Generates the PDF from the letter's HTML content and sends via Resend. Use demand_letters_create first to generate the letter, then this tool to send it.",
    inputSchema: demandLettersSendEmailSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleDemandLettersSendEmail(supabase, params);
  });
}
