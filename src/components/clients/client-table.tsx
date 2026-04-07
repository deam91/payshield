import Link from "next/link";
import { PaymentScoreBadge } from "@/components/clients/payment-score-badge";
import type { ScoreLabel } from "@/lib/payment-scores";
import type { Client } from "@/types";

interface ClientTableProps {
  clients: Client[];
  scores?: Map<string, { label: ScoreLabel }>;
}

export function ClientTable({ clients, scores }: ClientTableProps) {
  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
          $ no_clients_yet
        </p>
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // add one to start sending invoices and contracts
        </p>
        <Link
          href="/clients/new"
          className="glow-primary mt-2 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90"
        >
          $ add_client
          <span aria-hidden>→</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-[family-name:var(--font-tech-mono)]">
        <thead>
          <tr className="border-b border-border/60 bg-background/30">
            {["› client", "› email", "› company", "› phone", "› payment_score"].map((h) => (
              <th
                key={h}
                className="px-4 py-2.5 text-left text-[9px] uppercase tracking-widest text-muted-foreground/60"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr
              key={client.id}
              className="group border-b border-border/30 border-l-2 border-l-transparent transition-colors last:border-b-0 hover:border-l-primary/60 hover:bg-background/40"
            >
              <td className="px-4 py-3">
                <Link
                  href={`/clients/${client.id}`}
                  className="text-[11px] font-semibold uppercase tracking-wider text-primary/90 hover:text-primary"
                >
                  {client.name}
                </Link>
              </td>
              <td className="px-4 py-3 text-[11px] text-foreground/85">
                {client.email}
              </td>
              <td className="px-4 py-3 text-[11px] text-foreground/85">
                {client.company ?? <span className="text-muted-foreground/50">--</span>}
              </td>
              <td className="px-4 py-3 text-[11px] text-foreground/85">
                {client.phone ?? <span className="text-muted-foreground/50">--</span>}
              </td>
              <td className="px-4 py-3">
                <PaymentScoreBadge score={scores?.get(client.id)?.label ?? "no_data"} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
