import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Expense } from "@/types";

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type");

  if (type !== "expenses") {
    return NextResponse.json({ error: "Invalid export type" }, { status: 400 });
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  const expenses = (data ?? []) as Expense[];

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

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="expenses-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}
