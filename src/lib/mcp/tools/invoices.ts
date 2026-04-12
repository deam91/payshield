import { calculateLateFee } from "@/lib/late-fees";
import { generateInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { storePdf } from "@/lib/pdf/storage";
import { createReminderSchedule } from "@/lib/reminders";
import { canCreateInvoice, getLimit } from "@/lib/tier-limits";
import type { Invoice, Profile } from "@/types";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";

// --- Schemas ---

const lineItemSchema = z.object({
  description: z.string(),
  quantity: z.number(),
  rate: z.number(),
  amount: z.number(),
});

const invoicesListSchema = z.object({
  status: z.enum(["draft", "sent", "viewed", "overdue", "paid", "cancelled"])
    .optional(),
  client_id: z.string().optional(),
  date_from: z.string().optional().describe("ISO date string"),
  date_to: z.string().optional().describe("ISO date string"),
});

const invoicesGetSchema = z.object({ id: z.string() });

const invoicesCreateSchema = z.object({
  client_id: z.string().describe("Client ID"),
  due_date: z.string().describe("Due date (ISO string)"),
  line_items: z.array(lineItemSchema).min(1),
  notes: z.string().optional(),
  tax_rate: z.number().optional().default(0),
  discount_amount: z.number().optional().default(0),
  currency: z.string().optional().default("USD"),
  supply_date: z.string().optional(),
});

const invoicesUpdateSchema = z.object({
  id: z.string(),
  due_date: z.string().optional(),
  line_items: z.array(lineItemSchema).optional(),
  notes: z.string().optional(),
  tax_rate: z.number().optional(),
  discount_amount: z.number().optional(),
});

const invoicesDeleteSchema = z.object({ id: z.string() });
const invoicesSendSchema = z.object({ id: z.string() });
const invoicesMarkPaidSchema = z.object({ id: z.string() });
const invoicesSendReminderSchema = z.object({ id: z.string() });
const invoicesSkipToStageSchema = z.object({
  id: z.string(),
  stage: z.enum([
    "reminder_friendly",
    "reminder_firm",
    "reminder_final",
    "late_fee_warning",
    "demand_letter",
  ]),
});
const invoicesApplyLateFeeSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleInvoicesList(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesListSchema>,
) {
  let query = supabase.from("invoices").select("*, client:clients(name, email), invoice_metrics(*)")
    .order("created_at", { ascending: false });
  if (params.status) query = query.eq("status", params.status);
  if (params.client_id) query = query.eq("client_id", params.client_id);
  if (params.date_from) query = query.gte("due_date", params.date_from);
  if (params.date_to) query = query.lte("due_date", params.date_to);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  const flat = (data ?? []).map((r: Record<string, unknown>) => {
    const { invoice_metrics, ...rest } = r;
    return { ...rest, ...((invoice_metrics as Record<string, unknown>) ?? {}) };
  });
  return toolResult(flat);
}

export async function handleInvoicesGet(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesGetSchema>,
) {
  const [{ data: invoice, error }, { data: stages }] = await Promise.all([
    supabase.from("invoices").select("*, client:clients(*), invoice_metrics(*)").eq("id", params.id)
      .single(),
    supabase.from("reminder_stages").select("*").eq("invoice_id", params.id)
      .order("stage_number"),
  ]);
  if (error || !invoice) return toolError("not_found", "Invoice not found");
  const { invoice_metrics, ...rest } = invoice as Record<string, unknown>;
  const flat = { ...rest, ...((invoice_metrics as Record<string, unknown>) ?? {}) };
  return toolResult({ ...flat, reminder_stages: stages ?? [] });
}

export async function handleInvoicesCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof invoicesCreateSchema>,
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString();
  const { count } = await supabase
    .from("invoices")
    .select("id", { count: "exact", head: true })
    .gte("created_at", monthStart);

  if (!canCreateInvoice(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "invoicesPerMonth");
    return tierLimitError("invoices per month", limit, count ?? 0);
  }

  const subtotal = params.line_items.reduce((sum, item) => sum + item.amount, 0);
  // Mirror frontend logic: discount applied first, then tax on the discounted amount
  const taxable = Math.max(0, subtotal - (params.discount_amount ?? 0));
  const taxAmount = Math.round(taxable * (params.tax_rate ?? 0) / 100 * 100) / 100;
  const amount = taxable + taxAmount;

  const { data: lastInvoice } = await supabase
    .from("invoices")
    .select("invoice_number")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const lastNum = lastInvoice?.invoice_number
    ? parseInt(lastInvoice.invoice_number.replace(/\D/g, ""), 10)
    : 0;
  const invoiceNumber = `INV-${String(lastNum + 1).padStart(3, "0")}`;

  const { data, error } = await supabase
    .from("invoices")
    .insert({
      user_id: profile.id,
      client_id: params.client_id,
      invoice_number: invoiceNumber,
      status: "draft",
      amount,
      currency: params.currency ?? "USD",
      due_date: params.due_date,
      line_items: params.line_items,
      notes: params.notes ?? null,
      tax_rate: params.tax_rate ?? 0,
      tax_amount: taxAmount,
      discount_amount: params.discount_amount ?? 0,
      supply_date: params.supply_date ?? null,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);

  // Generate and store PDF immediately - mirrors frontend behaviour so the
  // Edge Function can attach it when the invoice is sent via email.
  try {
    const pdfBuffer = await generateInvoicePdf(data as Invoice, profile);
    const pdfUrl = await storePdf(supabase, profile.id, "invoices", data.id, pdfBuffer);
    await supabase.from("invoices").update({ pdf_url: pdfUrl }).eq("id", data.id);
    return toolResult({ ...data, pdf_url: pdfUrl });
  } catch {
    // PDF generation failure is non-fatal - invoice is created, PDF can be regenerated
    return toolResult(data);
  }
}

export async function handleInvoicesUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesUpdateSchema>,
) {
  const { id, ...updates } = params;

  const { data: existing } = await supabase.from("invoices").select("status")
    .eq("id", id).single();
  if (!existing) return toolError("not_found", "Invoice not found");
  if (existing.status !== "draft") {
    return toolError("invalid_state", "Can only update draft invoices");
  }

  if (updates.line_items) {
    const subtotal = updates.line_items.reduce((sum, item) => sum + item.amount, 0);
    const discount = (updates as Record<string, unknown>).discount_amount as number ?? 0;
    const taxRate = updates.tax_rate ?? 0;
    // Mirror frontend logic: discount applied first, then tax on the discounted amount
    const taxable = Math.max(0, subtotal - discount);
    const taxAmount = Math.round(taxable * taxRate / 100 * 100) / 100;
    (updates as Record<string, unknown>).amount = taxable + taxAmount;
    (updates as Record<string, unknown>).tax_amount = taxAmount;
  }

  const { data, error } = await supabase.from("invoices").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Invoice not found");
  return toolResult(data);
}

export async function handleInvoicesDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesDeleteSchema>,
) {
  const { data: invoice } = await supabase.from("invoices").select("status").eq(
    "id",
    params.id,
  ).single();
  if (!invoice) return toolError("not_found", "Invoice not found");
  if (invoice.status !== "draft") {
    return toolError("invalid_state", "Can only delete draft invoices");
  }

  const { error } = await supabase.from("invoices").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleInvoicesSend(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof invoicesSendSchema>,
) {
  const { data: invoice, error: fetchError } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", params.id)
    .single();

  if (fetchError || !invoice) {
    return toolError("not_found", "Invoice not found");
  }
  if (!invoice.client) {
    return toolError("validation_error", "Invoice has no client assigned");
  }
  if (invoice.status !== "draft" && invoice.status !== "sent") {
    return toolError(
      "invalid_state",
      `Cannot send invoice with status: ${invoice.status}`,
    );
  }

  const { error } = await supabase.from("invoices").update({ status: "sent" })
    .eq("id", params.id);
  if (error) return toolError("provider_error", error.message);

  // Create reminder stages - mirrors frontend API route behaviour
  const reminderStages = createReminderSchedule(invoice.due_date, profile.subscription_tier);
  if (reminderStages.length > 0) {
    await supabase.from("reminder_stages").insert(
      reminderStages.map((stage) => ({
        invoice_id: params.id,
        stage: stage.stage,
        stage_number: stage.stage_number,
        scheduled_for: stage.scheduled_for,
        channel: stage.channel,
        is_paused: false,
        is_skipped: false,
      })),
    );
  }

  return toolResult({ sent: true, id: params.id, status: "sent" });
}

export async function handleInvoicesMarkPaid(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesMarkPaidSchema>,
) {
  const { data, error } = await supabase
    .from("invoices")
    .update({ status: "paid", paid_date: new Date().toISOString() })
    .eq("id", params.id)
    .select()
    .single();

  if (error || !data) return toolError("not_found", "Invoice not found");
  return toolResult(data);
}

export async function handleInvoicesSendReminder(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesSendReminderSchema>,
) {
  const { data: invoice } = await supabase.from("invoices").select("status").eq(
    "id",
    params.id,
  ).single();
  if (!invoice) return toolError("not_found", "Invoice not found");
  if (
    invoice.status !== "sent" && invoice.status !== "overdue" &&
    invoice.status !== "viewed"
  ) {
    return toolError(
      "invalid_state",
      "Can only send reminders for sent, viewed, or overdue invoices",
    );
  }

  const { data: stages } = await supabase
    .from("reminder_stages")
    .select("*")
    .eq("invoice_id", params.id)
    .is("sent_at", null)
    .eq("is_paused", false)
    .eq("is_skipped", false)
    .order("stage_number")
    .limit(1);

  if (!stages?.length) {
    return toolError("invalid_state", "No pending reminder stages to send");
  }

  const nextStage = stages[0];
  const { error } = await supabase
    .from("reminder_stages")
    .update({ sent_at: new Date().toISOString() })
    .eq("id", nextStage.id);

  if (error) return toolError("provider_error", error.message);
  return toolResult({
    sent: true,
    stage: nextStage.stage,
    stage_number: nextStage.stage_number,
  });
}

export async function handleInvoicesSkipToStage(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesSkipToStageSchema>,
) {
  const { error: skipError } = await supabase
    .from("reminder_stages")
    .update({ is_skipped: true })
    .eq("invoice_id", params.id)
    .lt("stage", params.stage)
    .is("sent_at", null);

  if (skipError) return toolError("provider_error", skipError.message);
  return toolResult({ skipped_to: params.stage, invoice_id: params.id });
}

export async function handleInvoicesApplyLateFee(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof invoicesApplyLateFeeSchema>,
) {
  const [{ data: invoice }, { data: metrics }] = await Promise.all([
    supabase.from("invoices").select("id, status, amount").eq("id", params.id).single(),
    supabase.from("invoice_metrics").select("late_fee_applied_at").eq("invoice_id", params.id).single(),
  ]);

  if (!invoice) return toolError("not_found", "Invoice not found");
  if (invoice.status !== "overdue") {
    return toolError(
      "invalid_state",
      "Can only apply late fee to overdue invoices",
    );
  }
  if (metrics?.late_fee_applied_at) {
    return toolError("invalid_state", "Late fee already applied");
  }

  const fee = calculateLateFee(
    invoice.amount,
    profile.late_fee_type,
    profile.late_fee_value,
  );
  if (fee === 0) {
    return toolError(
      "validation_error",
      "Late fee value is zero - configure in settings",
    );
  }

  const [{ data: updatedInvoice, error: invErr }, { error: metErr }] = await Promise.all([
    supabase.from("invoices").update({ amount: invoice.amount + fee }).eq("id", params.id).select().single(),
    supabase.from("invoice_metrics").update({
      late_fee_amount: fee,
      late_fee_applied_at: new Date().toISOString(),
    }).eq("invoice_id", params.id),
  ]);

  if (invErr || metErr) return toolError("provider_error", (invErr ?? metErr)!.message);
  return toolResult({ ...updatedInvoice, late_fee_amount: fee });
}

// --- Registration ---

export function registerInvoiceTools(server: McpServer) {
  server.registerTool("invoices_list", {
    description: "List invoices with filters (status, client, date range)",
    inputSchema: invoicesListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesList(supabase, params);
  });

  server.registerTool("invoices_get", {
    description: "Get a single invoice with line items and reminder status",
    inputSchema: invoicesGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesGet(supabase, params);
  });

  server.registerTool("invoices_create", {
    description:
      "Create a draft invoice (line items, client, due date, tax, notes)",
    inputSchema: invoicesCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleInvoicesCreate(supabase, profile, params);
  });

  server.registerTool("invoices_update", {
    description: "Update a draft invoice",
    inputSchema: invoicesUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesUpdate(supabase, params);
  });

  server.registerTool("invoices_delete", {
    description: "Delete a draft invoice (only drafts)",
    inputSchema: invoicesDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesDelete(supabase, params);
  });

  server.registerTool("invoices_send", {
    description: "Send invoice via email to client (moves status to sent) and creates reminder stages based on subscription tier",
    inputSchema: invoicesSendSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleInvoicesSend(supabase, profile, params);
  });

  server.registerTool("invoices_mark_paid", {
    description: "Mark an invoice as paid",
    inputSchema: invoicesMarkPaidSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesMarkPaid(supabase, params);
  });

  server.registerTool("invoices_send_reminder", {
    description: "Manually trigger a reminder for an overdue invoice",
    inputSchema: invoicesSendReminderSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesSendReminder(supabase, params);
  });

  server.registerTool("invoices_skip_to_stage", {
    description: "Jump to a specific reminder stage",
    inputSchema: invoicesSkipToStageSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesSkipToStage(supabase, params);
  });

  server.registerTool("invoices_apply_late_fee", {
    description: "Apply late fee to an overdue invoice",
    inputSchema: invoicesApplyLateFeeSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleInvoicesApplyLateFee(supabase, profile, params);
  });
}
