import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentScoreBadge } from "@/components/clients/payment-score-badge";
import type { ScoreLabel } from "@/lib/payment-scores";
import { UserGroupIcon } from "@heroicons/react/24/outline";
import type { Client } from "@/types";

interface ClientTableProps {
  clients: Client[];
  scores?: Map<string, { label: ScoreLabel }>;
}

export function ClientTable({ clients, scores }: ClientTableProps) {
  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
        <UserGroupIcon className="size-10 text-muted-foreground/40 mb-3" />
        <p className="text-sm font-medium mb-1">No clients yet</p>
        <p className="text-sm text-muted-foreground mb-4">
          Add your first client to start sending invoices and contracts.
        </p>
        <Link
          href="/clients/new"
          className="inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-on-primary-container hover:bg-primary-container/90 transition-colors"
        >
          Add Client
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Company</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Payment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((client) => (
            <TableRow key={client.id}>
              <TableCell>
                <Link
                  href={`/clients/${client.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {client.name}
                </Link>
              </TableCell>
              <TableCell>{client.email}</TableCell>
              <TableCell className="text-muted-foreground">
                {client.company ?? "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {client.phone ?? "—"}
              </TableCell>
              <TableCell>
                <PaymentScoreBadge score={scores?.get(client.id)?.label ?? "no_data"} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
