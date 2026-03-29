import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Expense, Invoice, TimeEntry } from "@/types";

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildExpensesCsv(expenses: Expense[]): string {
  const headers = [
    "Date",
    "Description",
    "Category",
    "Amount",
    "Currency",
    "Billable",
    "Receipt URL",
  ];

  const rows = expenses.map((e) =>
    [
      e.date,
      escapeCsv(e.description),
      e.category,
      e.amount.toFixed(2),
      e.currency,
      e.is_billable ? "Yes" : "No",
      e.receipt_url ?? "",
    ].join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

function buildInvoicesCsv(invoices: Invoice[]): string {
  const headers = [
    "Invoice Number",
    "Client",
    "Amount",
    "Currency",
    "Status",
    "Due Date",
    "Paid Date",
  ];

  const rows = invoices.map((i) =>
    [
      escapeCsv(i.invoice_number),
      escapeCsv(i.client?.name ?? ""),
      i.amount.toFixed(2),
      i.currency,
      i.status,
      i.due_date,
      i.paid_date ?? "",
    ].join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

function buildTimeCsv(entries: TimeEntry[]): string {
  const headers = [
    "Project",
    "Description",
    "Date",
    "Duration (hours)",
    "Billable",
  ];

  const rows = entries.map((t) =>
    [
      escapeCsv(t.project?.name ?? ""),
      escapeCsv(t.description ?? ""),
      t.start_time.split("T")[0],
      t.duration_minutes != null ? (t.duration_minutes / 60).toFixed(2) : "",
      t.is_billable ? "Yes" : "No",
    ].join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type");
  const validTypes = ["expenses", "invoices", "time", "all"];

  if (!type || !validTypes.includes(type)) {
    return NextResponse.json(
      { error: "Invalid export type. Use: expenses, invoices, time, or all" },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().toISOString().split("T")[0];

  // Fetch requested data in parallel
  const needExpenses = type === "expenses" || type === "all";
  const needInvoices = type === "invoices" || type === "all";
  const needTime = type === "time" || type === "all";

  const [expensesRes, invoicesRes, timeRes] = await Promise.all([
    needExpenses
      ? supabase.from("expenses").select("*").order("date", { ascending: false })
      : Promise.resolve({ data: null }),
    needInvoices
      ? supabase
          .from("invoices")
          .select("*, client:clients(*)")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: null }),
    needTime
      ? supabase
          .from("time_entries")
          .select("*, project:projects(*)")
          .order("start_time", { ascending: false })
      : Promise.resolve({ data: null }),
  ]);

  const expenses = (expensesRes.data ?? []) as Expense[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];
  const timeEntries = (timeRes.data ?? []) as TimeEntry[];

  if (type === "expenses") {
    const csv = buildExpensesCsv(expenses);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="expenses-${today}.csv"`,
      },
    });
  }

  if (type === "invoices") {
    const csv = buildInvoicesCsv(invoices);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="invoices-${today}.csv"`,
      },
    });
  }

  if (type === "time") {
    const csv = buildTimeCsv(timeEntries);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="time-entries-${today}.csv"`,
      },
    });
  }

  // "all" — combine into a single multi-section CSV
  const sections = [
    "=== EXPENSES ===",
    buildExpensesCsv(expenses),
    "",
    "=== INVOICES ===",
    buildInvoicesCsv(invoices),
    "",
    "=== TIME ENTRIES ===",
    buildTimeCsv(timeEntries),
  ].join("\n");

  return new NextResponse(sections, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="payshield-export-${today}.csv"`,
    },
  });
}
