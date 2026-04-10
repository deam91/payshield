import { InvoiceForm } from "@/components/invoices/invoice-form";
import { createClient } from "@/lib/supabase/server";
import type { Client } from "@/types";

export const metadata = {
  title: "New Invoice",
};

export default async function NewInvoicePage() {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("name", { ascending: true });

  const typedClients = (clients ?? []) as Client[];

  const { count } = await supabase
    .from("invoices")
    .select("*", { count: "exact", head: true });

  const nextNumber = (count ?? 0) + 1;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //02.new - invoices.create
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          New <span className="text-primary">invoice</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // draft · price · issue to client
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </p>
      </div>
      <InvoiceForm clients={typedClients} nextInvoiceNumber={nextNumber} />
    </div>
  );
}
