import { createClient } from "@/lib/supabase/server";
import { ExpenseForm } from "@/components/expenses/expense-form";
import type { Project, Client } from "@/types";

export default async function NewExpensePage() {
  const supabase = await createClient();

  const [projectsRes, clientsRes] = await Promise.all([
    supabase.from("projects").select("*").order("name"),
    supabase.from("clients").select("*").order("name"),
  ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const clients = (clientsRes.data ?? []) as Client[];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Expense</h1>
        <p className="text-sm text-muted-foreground">
          Record a business expense
        </p>
      </div>

      <ExpenseForm projects={projects} clients={clients} />
    </div>
  );
}
