import { NextResponse } from "next/server";
import {
  DEMAND_LETTER_TEMPLATES,
  fillTemplate,
  type TemplateVariables,
} from "@/lib/demand-letters/templates";
import { formatCurrency, formatDate } from "@/lib/utils";
import { convert } from "html-to-text";

const VALID_CURRENCIES = ["EUR", "USD", "GBP"] as const;
type Currency = (typeof VALID_CURRENCIES)[number];

const MAX_FIELD_LEN = 200;
const MAX_DESCRIPTION_LEN = 500;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function readNumber(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    const templateKey = readString(body.templateKey, 50);
    if (!(templateKey in DEMAND_LETTER_TEMPLATES)) {
      return NextResponse.json({ error: "Invalid template" }, { status: 400 });
    }

    const currencyRaw = readString(body.currency, 10);
    if (!(VALID_CURRENCIES as readonly string[]).includes(currencyRaw)) {
      return NextResponse.json({ error: "Invalid currency" }, { status: 400 });
    }
    const currency = currencyRaw as Currency;

    const amount = readNumber(body.amount);
    const days_overdue = readNumber(body.days_overdue);
    if (amount === null || days_overdue === null) {
      return NextResponse.json({ error: "Invalid amount or days overdue" }, { status: 400 });
    }

    const freelancer_name = readString(body.freelancer_name, MAX_FIELD_LEN);
    const freelancer_business = readString(body.freelancer_business, MAX_FIELD_LEN);
    const client_name = readString(body.client_name, MAX_FIELD_LEN);
    const client_company = readString(body.client_company, MAX_FIELD_LEN);
    const invoice_number = readString(body.invoice_number, MAX_FIELD_LEN);
    const service_description = readString(body.service_description, MAX_DESCRIPTION_LEN);

    if (!freelancer_name || !client_name || !invoice_number || !service_description) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const variables: TemplateVariables = {
      client_name: escapeHtml(client_name),
      client_company: escapeHtml(client_company),
      amount: escapeHtml(formatCurrency(amount, currency)),
      currency: escapeHtml(currency),
      invoice_number: escapeHtml(invoice_number),
      due_date: escapeHtml(
        formatDate(new Date(Date.now() - days_overdue * 24 * 60 * 60 * 1000).toISOString())
      ),
      days_overdue: String(Math.floor(days_overdue)),
      freelancer_name: escapeHtml(freelancer_name),
      freelancer_business: escapeHtml(freelancer_business || freelancer_name),
      service_description: escapeHtml(service_description),
      late_fee_amount: "",
      total_with_fees: escapeHtml(formatCurrency(amount, currency)),
      date: escapeHtml(formatDate(new Date().toISOString())),
    };

    const html = fillTemplate(templateKey, variables);
    const text = convert(html, { wordwrap: 80 });
    return NextResponse.json({ html, text });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
