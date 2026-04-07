import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";

interface WaitlistRow {
  id: string;
  email: string;
  source: string | null;
  created_at: string;
}

interface PageProps {
  searchParams: Promise<{ source?: string; page?: string }>;
}

const PAGE_SIZE = 50;
const SOURCES = ["all", "hero", "cta-band", "footer", "unknown"] as const;

export default async function AdminWaitlistPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sourceFilter = params.source ?? "all";
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const admin = createAdminClient();

  let query = admin
    .from("waitlist")
    .select("id, email, source, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  if (sourceFilter !== "all") {
    query = query.eq("source", sourceFilter);
  }

  const { data, count, error } = await query;
  const rows = (data ?? []) as WaitlistRow[];

  // Per-source totals (always all-time, ignores pagination + filter).
  const { data: bySource } = await admin
    .from("waitlist")
    .select("source");
  const sourceCounts = (bySource ?? []).reduce<Record<string, number>>(
    (acc, row) => {
      const k = row.source ?? "unknown";
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    },
    {}
  );
  const total = bySource?.length ?? 0;

  const totalPages = count ? Math.max(1, Math.ceil(count / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Waitlist</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total.toLocaleString()} signups across all sources
          </p>
        </div>
        <a
          href="/admin/waitlist/export.csv"
          className="rounded-md border border-border bg-surface-low px-3 py-2 font-mono text-[11px] uppercase tracking-widest text-foreground transition-colors hover:bg-surface-high"
        >
          Export CSV
        </a>
      </div>

      {/* Source breakdown */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
        {(["hero", "cta-band", "footer", "unknown"] as const).map((src) => (
          <div key={src} className="bg-surface-low p-4">
            <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {src}
            </div>
            <div className="mt-1 text-2xl font-semibold">
              {(sourceCounts[src] ?? 0).toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
        <span className="text-muted-foreground">filter:</span>
        {SOURCES.map((src) => {
          const isActive = sourceFilter === src;
          return (
            <Link
              key={src}
              href={src === "all" ? "/admin/waitlist" : `/admin/waitlist?source=${src}`}
              className={
                isActive
                  ? "rounded-sm border border-primary/50 bg-primary/10 px-2 py-1 text-primary"
                  : "rounded-sm border border-border bg-surface-low px-2 py-1 text-muted-foreground hover:text-foreground"
              }
            >
              {src}
            </Link>
          );
        })}
      </div>

      {/* Table */}
      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Failed to load: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-md border border-border bg-surface-low p-8 text-center text-sm text-muted-foreground">
          No signups yet for this filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-low font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id} className="bg-background hover:bg-surface-low/50">
                  <td className="px-4 py-2.5 font-mono text-[12px]">{row.email}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-sm border border-border bg-surface-low px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      {row.source ?? "unknown"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Link
                href={buildHref(sourceFilter, page - 1)}
                className="rounded-sm border border-border bg-surface-low px-2 py-1 hover:text-foreground"
              >
                ← Prev
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildHref(sourceFilter, page + 1)}
                className="rounded-sm border border-border bg-surface-low px-2 py-1 hover:text-foreground"
              >
                Next →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function buildHref(source: string, page: number): string {
  const params = new URLSearchParams();
  if (source !== "all") params.set("source", source);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/waitlist?${qs}` : "/admin/waitlist";
}
