import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FeedbackCategory, FeedbackStatus } from "@/types";
import { FeedbackRow } from "./feedback-row";

interface FeedbackWithEmail {
  id: string;
  user_id: string;
  category: FeedbackCategory;
  title: string;
  description: string;
  screenshot_url: string | null;
  page_url: string;
  status: FeedbackStatus;
  created_at: string;
  email: string | null;
}

interface PageProps {
  searchParams: Promise<{ category?: string; status?: string; page?: string }>;
}

const PAGE_SIZE = 25;
const CATEGORIES = ["all", "bug", "feature"] as const;
const STATUSES = ["all", "new", "reviewed", "resolved"] as const;

export default async function AdminFeedbackPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const categoryFilter = params.category ?? "all";
  const statusFilter = params.status ?? "all";
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const admin = createAdminClient();

  let query = admin
    .from("feedback")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  if (categoryFilter !== "all") {
    query = query.eq("category", categoryFilter);
  }
  if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, count, error } = await query;
  const rows = (data ?? []) as FeedbackWithEmail[];

  // Fetch user emails for the feedback rows
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const emailMap = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    for (const p of profiles ?? []) {
      if (p.email) emailMap.set(p.id, p.email);
    }
  }

  // Generate signed URLs for screenshots (1 hour expiry).
  // screenshot_url stores the storage path (e.g. "user-id/timestamp-file.png").
  // Old rows may have a full public URL — extract the path from those.
  const BUCKET_PREFIX = "/storage/v1/object/public/feedback/";
  function toStoragePath(raw: string): string {
    const idx = raw.indexOf(BUCKET_PREFIX);
    if (idx !== -1) return decodeURIComponent(raw.slice(idx + BUCKET_PREFIX.length));
    return raw;
  }

  const signedUrlMap = new Map<string, string>();
  const pathEntries = rows
    .filter((r) => !!r.screenshot_url)
    .map((r) => ({ raw: r.screenshot_url!, path: toStoragePath(r.screenshot_url!) }));

  const storagePaths = pathEntries.map((e) => e.path);
  if (storagePaths.length > 0) {
    const { data: signed } = await admin.storage
      .from("feedback")
      .createSignedUrls(storagePaths, 3600);
    if (signed) {
      for (let i = 0; i < signed.length; i++) {
        const s = signed[i];
        if (s.signedUrl) {
          signedUrlMap.set(pathEntries[i].raw, s.signedUrl);
        }
      }
    }
  }

  const enrichedRows = rows.map((row) => ({
    ...row,
    email: emailMap.get(row.user_id) ?? null,
    screenshot_url: row.screenshot_url
      ? signedUrlMap.get(row.screenshot_url) ?? null
      : null,
  }));

  // Totals for status summary
  const { data: allFeedback } = await admin
    .from("feedback")
    .select("status");
  const statusCounts = (allFeedback ?? []).reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.status] = (acc[row.status] ?? 0) + 1;
      return acc;
    },
    {}
  );
  const total = allFeedback?.length ?? 0;
  const totalPages = count ? Math.max(1, Math.ceil(count / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Feedback</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total.toLocaleString()} submissions
          </p>
        </div>
      </div>

      {/* Status breakdown */}
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
        {(["new", "reviewed", "resolved"] as const).map((s) => (
          <div key={s} className="bg-surface-low p-4">
            <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {s}
            </div>
            <div className="mt-1 text-2xl font-semibold">
              {(statusCounts[s] ?? 0).toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">category:</span>
          {CATEGORIES.map((cat) => {
            const isActive = categoryFilter === cat;
            return (
              <Link
                key={cat}
                href={buildHref(cat === "all" ? undefined : cat, statusFilter === "all" ? undefined : statusFilter)}
                className={
                  isActive
                    ? "rounded-sm border border-primary/50 bg-primary/10 px-2 py-1 text-primary"
                    : "rounded-sm border border-border bg-surface-low px-2 py-1 text-muted-foreground hover:text-foreground"
                }
              >
                {cat}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">status:</span>
          {STATUSES.map((st) => {
            const isActive = statusFilter === st;
            return (
              <Link
                key={st}
                href={buildHref(categoryFilter === "all" ? undefined : categoryFilter, st === "all" ? undefined : st)}
                className={
                  isActive
                    ? "rounded-sm border border-primary/50 bg-primary/10 px-2 py-1 text-primary"
                    : "rounded-sm border border-border bg-surface-low px-2 py-1 text-muted-foreground hover:text-foreground"
                }
              >
                {st}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Table */}
      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Failed to load: {error.message}
        </div>
      ) : enrichedRows.length === 0 ? (
        <div className="rounded-md border border-border bg-surface-low p-8 text-center text-sm text-muted-foreground">
          No feedback yet for this filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-low font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Page</th>
                <th className="px-4 py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {enrichedRows.map((row) => (
                <FeedbackRow key={row.id} feedback={row} />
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
                href={buildHref(
                  categoryFilter === "all" ? undefined : categoryFilter,
                  statusFilter === "all" ? undefined : statusFilter,
                  page - 1
                )}
                className="rounded-sm border border-border bg-surface-low px-2 py-1 hover:text-foreground"
              >
                ← Prev
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildHref(
                  categoryFilter === "all" ? undefined : categoryFilter,
                  statusFilter === "all" ? undefined : statusFilter,
                  page + 1
                )}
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

function buildHref(category?: string, status?: string, page?: number): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (status) params.set("status", status);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/feedback?${qs}` : "/admin/feedback";
}
