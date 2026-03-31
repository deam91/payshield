import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface SearchResult {
  category: string;
  id: string;
  title: string;
  subtitle: string | null;
  href: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pattern = `%${q}%`;

  const [invoices, clients, contracts, projects, tasks, expenses] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, invoice_number, amount, client:clients(name)")
      .ilike("invoice_number", pattern)
      .limit(5),
    supabase
      .from("clients")
      .select("id, name, email, company")
      .or(`name.ilike.${pattern},email.ilike.${pattern},company.ilike.${pattern}`)
      .limit(5),
    supabase
      .from("contracts")
      .select("id, title")
      .ilike("title", pattern)
      .limit(5),
    supabase
      .from("projects")
      .select("id, name")
      .ilike("name", pattern)
      .limit(5),
    supabase
      .from("tasks")
      .select("id, title")
      .ilike("title", pattern)
      .limit(5),
    supabase
      .from("expenses")
      .select("id, description, amount")
      .ilike("description", pattern)
      .limit(5),
  ]);

  const results: SearchResult[] = [];

  for (const inv of invoices.data ?? []) {
    const client = inv.client as unknown as { name: string } | null;
    const clientName = client?.name;
    results.push({
      category: "Invoices",
      id: inv.id,
      title: inv.invoice_number,
      subtitle: clientName || null,
      href: `/invoices/${inv.id}`,
    });
  }

  for (const c of clients.data ?? []) {
    results.push({
      category: "Clients",
      id: c.id,
      title: c.name,
      subtitle: c.company || c.email,
      href: `/clients/${c.id}`,
    });
  }

  for (const ct of contracts.data ?? []) {
    results.push({
      category: "Contracts",
      id: ct.id,
      title: ct.title,
      subtitle: null,
      href: `/contracts/${ct.id}`,
    });
  }

  for (const p of projects.data ?? []) {
    results.push({
      category: "Projects",
      id: p.id,
      title: p.name,
      subtitle: null,
      href: `/projects/${p.id}`,
    });
  }

  for (const t of tasks.data ?? []) {
    results.push({
      category: "Tasks",
      id: t.id,
      title: t.title,
      subtitle: null,
      href: `/tasks/${t.id}`,
    });
  }

  for (const e of expenses.data ?? []) {
    results.push({
      category: "Expenses",
      id: e.id,
      title: e.description || "Untitled expense",
      subtitle: null,
      href: `/expenses`,
    });
  }

  return NextResponse.json(results);
}
