import { ExpenseForm } from "@/components/expenses/expense-form";
import { createClient } from "@/lib/supabase/server";
import type { Client, Project } from "@/types";

export const metadata = {
  title: "Log Expense",
};

export default async function NewExpensePage() {
  const supabase = await createClient();

  const [projectsRes, clientsRes] = await Promise.all([
    supabase.from("projects").select("*").order("name"),
    supabase.from("clients").select("*").order("name"),
  ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const clients = (clientsRes.data ?? []) as Client[];

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //09.new - expenses.create
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          Log <span className="text-primary">expense</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // record · attach receipt · tag billable
        </p>
      </div>
      <div className="mx-auto w-full max-w-2xl">
        <ExpenseForm projects={projects} clients={clients} />
      </div>
    </div>
  );
}
