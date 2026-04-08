# Cache-First Data Fetching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement cache-first, stale-while-revalidate data fetching across all
PayShield pages using React Query hydration.

**Architecture:** Server Components prefetch data into React Query cache and
dehydrate it. Client Components hydrate the cache and manage background
refetches. Realtime events and mutations invalidate specific cache keys instead
of calling `router.refresh()`. SSR is preserved for initial loads.

**Tech Stack:** Next.js 16, React 19, @tanstack/react-query 5.95, Supabase

**Base path:**
`/Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield`

**Important:** The project's AGENTS.md warns: "This is NOT the Next.js you
know." Before writing any Next.js code, check `node_modules/next/dist/docs/` for
current API conventions.

---

## Task 1: React Query Infrastructure

**Files:**

- Create: `src/lib/query/query-client.ts`
- Create: `src/lib/query/query-keys.ts`
- Create: `src/lib/query/query-provider.tsx`
- Create: `src/lib/query/index.ts`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Create QueryClient factory**

Create `src/lib/query/query-client.ts`:

```typescript
import {
  defaultShouldDehydrateQuery,
  QueryClient,
} from "@tanstack/react-query";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: true,
        refetchOnMount: true,
        retry: 1,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (typeof window === "undefined") {
    return makeQueryClient();
  }
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}
```

- [ ] **Step 2: Create centralized query keys**

Create `src/lib/query/query-keys.ts`:

```typescript
export const queryKeys = {
  invoices: {
    all: ["invoices"] as const,
    list: () => ["invoices", "list"] as const,
    detail: (id: string) => ["invoices", "detail", id] as const,
    overdue: () => ["invoices", "overdue"] as const,
  },
  clients: {
    all: ["clients"] as const,
    list: () => ["clients", "list"] as const,
    detail: (id: string) => ["clients", "detail", id] as const,
    scores: (ids: string[]) => ["clients", "scores", ...ids] as const,
  },
  projects: {
    all: ["projects"] as const,
    list: (status?: string) => ["projects", "list", status] as const,
    detail: (id: string) => ["projects", "detail", id] as const,
    count: () => ["projects", "count"] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    list: () => ["tasks", "list"] as const,
    detail: (id: string) => ["tasks", "detail", id] as const,
    byProject: (projectId: string) => ["tasks", "project", projectId] as const,
  },
  timeEntries: {
    all: ["time_entries"] as const,
    weekly: (weekStart: string) =>
      ["time_entries", "weekly", weekStart] as const,
    running: () => ["time_entries", "running"] as const,
    byProject: (projectId: string) =>
      ["time_entries", "project", projectId] as const,
    byTask: (taskId: string) => ["time_entries", "task", taskId] as const,
  },
  reminderStages: {
    all: ["reminder_stages"] as const,
    byInvoice: (invoiceId: string) => ["reminder_stages", invoiceId] as const,
    sent: () => ["reminder_stages", "sent"] as const,
    pending: () => ["reminder_stages", "pending"] as const,
  },
  expenses: {
    all: ["expenses"] as const,
    list: () => ["expenses", "list"] as const,
  },
  contracts: {
    all: ["contracts"] as const,
    list: () => ["contracts", "list"] as const,
    detail: (id: string) => ["contracts", "detail", id] as const,
  },
  profiles: {
    all: ["profiles"] as const,
    current: () => ["profiles", "current"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
  },
} as const;
```

- [ ] **Step 3: Create QueryProvider**

Create `src/lib/query/query-provider.tsx`:

```typescript
"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "./query-client";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
```

- [ ] **Step 4: Create barrel export**

Create `src/lib/query/index.ts`:

```typescript
export { getQueryClient } from "./query-client";
export { queryKeys } from "./query-keys";
export { QueryProvider } from "./query-provider";
```

- [ ] **Step 5: Add QueryProvider to root layout**

Modify `src/app/layout.tsx`:

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { QueryProvider } from "@/lib/query";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "PayShield - Freelancer Business Platform",
  description:
    "Invoicing, contracts, time tracking, and payment reminders for freelancers.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

Expected: Build succeeds. No functional changes yet - the QueryProvider wraps
everything but no queries use it.

- [ ] **Step 7: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/lib/query/ src/app/layout.tsx
git commit -m "feat: add React Query infrastructure (QueryClient, keys, provider)"
```

---

## Task 2: Realtime Invalidation Hook

**Files:**

- Create: `src/hooks/use-realtime-invalidation.ts`
- Create: `src/components/realtime-invalidator.tsx`

- [ ] **Step 1: Create the realtime invalidation hook**

Create `src/hooks/use-realtime-invalidation.ts`:

```typescript
"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useRealtimeInvalidation(tables: string[], filter?: string) {
  const queryClient = useQueryClient();
  const tablesKey = tables.join(",");

  useEffect(() => {
    const supabase = createClient();
    const channels = tables.map((table) => {
      const channelName = `invalidate-${table}-${
        Math.random().toString(36).slice(2)
      }`;
      return supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table,
            ...(filter ? { filter } : {}),
          },
          () => {
            queryClient.invalidateQueries({ queryKey: [table] });
          },
        )
        .subscribe();
    });

    return () => {
      channels.forEach((ch) => supabase.removeChannel(ch));
    };
  }, [tablesKey, filter, queryClient]);
}
```

- [ ] **Step 2: Create the RealtimeInvalidator component**

Create `src/components/realtime-invalidator.tsx`:

```typescript
"use client";

import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";

interface RealtimeInvalidatorProps {
  tables: string[];
  filter?: string;
}

export function RealtimeInvalidator({
  tables,
  filter,
}: RealtimeInvalidatorProps) {
  useRealtimeInvalidation(tables, filter);
  return null;
}
```

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/hooks/use-realtime-invalidation.ts src/components/realtime-invalidator.tsx
git commit -m "feat: add realtime cache invalidation hook and component"
```

---

## Task 3: Extract Supabase Query Functions

**Files:**

- Create: `src/lib/supabase/queries.ts`

Extract every distinct Supabase data-fetching query from all pages into reusable
functions. Each function accepts a `SupabaseClient` parameter so it can be
called from both server (prefetch) and client (useQuery).

- [ ] **Step 1: Create queries.ts with all extracted query functions**

Create `src/lib/supabase/queries.ts`:

```typescript
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Client,
  Contract,
  Expense,
  Invoice,
  Profile,
  Project,
  ReminderStage,
  ReminderStageRecord,
  Task,
  TimeEntry,
} from "@/types";
import { endOfMonth, endOfWeek, startOfMonth, startOfWeek } from "date-fns";
import {
  getClientPaymentScores,
  type PaymentScore,
} from "@/lib/payment-scores-server";

// ─── Invoices ───────────────────────────────────────────

export async function fetchInvoicesWithClients(
  supabase: SupabaseClient,
): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .neq("status", "draft")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Invoice[];
}

export async function fetchOverdueInvoices(
  supabase: SupabaseClient,
  limit = 5,
): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("status", "overdue")
    .order("due_date", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Invoice[];
}

export async function fetchInvoiceDetail(
  supabase: SupabaseClient,
  id: string,
): Promise<Invoice> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Invoice;
}

export async function fetchClientInvoices(
  supabase: SupabaseClient,
  clientId: string,
): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Invoice[];
}

// ─── Clients ────────────────────────────────────────────

export async function fetchClients(
  supabase: SupabaseClient,
): Promise<Client[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Client[];
}

export async function fetchClientDetail(
  supabase: SupabaseClient,
  id: string,
): Promise<Client> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Client;
}

export async function fetchPaymentScores(
  supabase: SupabaseClient,
  clientIds: string[],
): Promise<Map<string, PaymentScore>> {
  return getClientPaymentScores(supabase, clientIds);
}

// ─── Contracts ──────────────────────────────────────────

export async function fetchContractsWithClients(
  supabase: SupabaseClient,
): Promise<Contract[]> {
  const { data, error } = await supabase
    .from("contracts")
    .select("*, client:clients(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Contract[];
}

export async function fetchContractDetail(
  supabase: SupabaseClient,
  id: string,
): Promise<Contract> {
  const { data, error } = await supabase
    .from("contracts")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Contract;
}

// ─── Projects ───────────────────────────────────────────

export async function fetchProjects(
  supabase: SupabaseClient,
  status?: string,
): Promise<Project[]> {
  let query = supabase
    .from("projects")
    .select("*, client:clients(*)")
    .order("created_at", { ascending: false });
  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function fetchProjectDetail(
  supabase: SupabaseClient,
  id: string,
): Promise<Project> {
  const { data, error } = await supabase
    .from("projects")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Project;
}

export async function fetchProjectCount(
  supabase: SupabaseClient,
): Promise<number> {
  const { count, error } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

// ─── Tasks ──────────────────────────────────────────────

export async function fetchTasksWithProjects(
  supabase: SupabaseClient,
): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*, project:projects(id, name)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Task[];
}

export async function fetchTaskDetail(
  supabase: SupabaseClient,
  id: string,
): Promise<Task> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*, project:projects(id, name, hourly_rate)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as Task;
}

export async function fetchProjectTasks(
  supabase: SupabaseClient,
  projectId: string,
): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId);
  if (error) throw error;
  return (data ?? []) as Task[];
}

export async function fetchAllTasksSummary(
  supabase: SupabaseClient,
): Promise<{ id: string; project_id: string; status: string }[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("id, project_id, status");
  if (error) throw error;
  return (data ?? []) as { id: string; project_id: string; status: string }[];
}

// ─── Time Entries ───────────────────────────────────────

export async function fetchWeeklyTimeEntries(
  supabase: SupabaseClient,
  weekStart: Date,
): Promise<TimeEntry[]> {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .gte("start_time", weekStart.toISOString())
    .lte("start_time", weekEnd.toISOString());
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

export async function fetchWeeklyTimeEntriesWithTasks(
  supabase: SupabaseClient,
  weekStart: Date,
): Promise<TimeEntry[]> {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const { data, error } = await supabase
    .from("time_entries")
    .select("*, task:tasks(id, title)")
    .gte("start_time", weekStart.toISOString())
    .lte("start_time", weekEnd.toISOString());
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

export async function fetchRunningTimeEntry(
  supabase: SupabaseClient,
): Promise<TimeEntry | null> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .eq("is_running", true)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as TimeEntry) ?? null;
}

export async function fetchProjectTimeEntries(
  supabase: SupabaseClient,
  projectId: string,
  limit = 10,
): Promise<TimeEntry[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .eq("project_id", projectId)
    .order("start_time", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

export async function fetchTaskTimeEntries(
  supabase: SupabaseClient,
  taskId: string,
  limit = 20,
): Promise<TimeEntry[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("*")
    .eq("task_id", taskId)
    .order("start_time", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

export async function fetchAllTimeEntriesSummary(
  supabase: SupabaseClient,
): Promise<{ project_id: string; duration_minutes: number | null }[]> {
  const { data, error } = await supabase
    .from("time_entries")
    .select("project_id, duration_minutes");
  if (error) throw error;
  return (data ?? []) as {
    project_id: string;
    duration_minutes: number | null;
  }[];
}

// ─── Reminder Stages ────────────────────────────────────

export async function fetchSentReminderStages(
  supabase: SupabaseClient,
): Promise<{ invoice_id: string; stage: ReminderStage }[]> {
  const { data, error } = await supabase
    .from("reminder_stages")
    .select("invoice_id, stage")
    .not("sent_at", "is", null)
    .order("stage_number", { ascending: false });
  if (error) throw error;
  return (data ?? []) as { invoice_id: string; stage: ReminderStage }[];
}

export async function fetchPendingReminderStages(
  supabase: SupabaseClient,
): Promise<
  { invoice_id: string; stage: ReminderStage; scheduled_for: string }[]
> {
  const { data, error } = await supabase
    .from("reminder_stages")
    .select("invoice_id, stage, scheduled_for")
    .is("sent_at", null)
    .eq("is_paused", false)
    .eq("is_skipped", false)
    .order("stage_number", { ascending: true });
  if (error) throw error;
  return (data ?? []) as {
    invoice_id: string;
    stage: ReminderStage;
    scheduled_for: string;
  }[];
}

export async function fetchInvoiceReminderStages(
  supabase: SupabaseClient,
  invoiceId: string,
): Promise<ReminderStageRecord[]> {
  const { data, error } = await supabase
    .from("reminder_stages")
    .select("*")
    .eq("invoice_id", invoiceId)
    .order("stage_number", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ReminderStageRecord[];
}

// ─── Expenses ───────────────────────────────────────────

export async function fetchExpenses(
  supabase: SupabaseClient,
): Promise<Expense[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function fetchProjectExpenses(
  supabase: SupabaseClient,
  projectId: string,
  limit = 10,
): Promise<Expense[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("project_id", projectId)
    .order("date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Expense[];
}

// ─── Profiles ───────────────────────────────────────────

export async function fetchCurrentProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return data as Profile;
}

// ─── Active Projects (for selectors) ───────────────────

export async function fetchActiveProjects(
  supabase: SupabaseClient,
): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("status", "active")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function fetchAllProjects(
  supabase: SupabaseClient,
): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function fetchAllClientNames(
  supabase: SupabaseClient,
): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("id, name");
  if (error) throw error;
  return (data ?? []) as { id: string; name: string }[];
}

export async function fetchProjectNames(
  supabase: SupabaseClient,
): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("id, name")
    .order("name");
  if (error) throw error;
  return (data ?? []) as { id: string; name: string }[];
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npx tsc --noEmit --pretty 2>&1 | head -20
```

Expected: No errors. If `getClientPaymentScores` import fails because it uses
server-only APIs, adjust the import path or make it accept a `SupabaseClient`
directly.

- [ ] **Step 3: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/lib/supabase/queries.ts
git commit -m "feat: extract all Supabase queries into reusable functions"
```

---

## Task 4: Migrate Expenses Page (simplest page, establishes the pattern)

**Files:**

- Modify: `src/app/(dashboard)/expenses/page.tsx`
- Create: `src/components/expenses/expenses-page-client.tsx`

- [ ] **Step 1: Create the client component**

Read the current `src/app/(dashboard)/expenses/page.tsx` to understand its full
rendering logic. Then create `src/components/expenses/expenses-page-client.tsx`
that contains all the rendering logic, using `useQuery` to get the data:

```typescript
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchExpenses } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Button } from "@/components/ui/button";
import { ExpenseTable } from "@/components/expenses/expense-table";
import { CategoryChart } from "@/components/expenses/category-chart";
import { ArrowDownTrayIcon, PlusIcon } from "@heroicons/react/24/outline";
import { formatCurrency } from "@/lib/utils";
import { endOfMonth, startOfMonth } from "date-fns";

export function ExpensesPageClient() {
  const supabase = createClient();

  const { data: expenses = [] } = useQuery({
    queryKey: queryKeys.expenses.list(),
    queryFn: () => fetchExpenses(supabase),
  });

  useRealtimeInvalidation(["expenses"]);

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const monthlyExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.date);
        return d >= monthStart && d <= monthEnd;
      }),
    [expenses, monthStart, monthEnd],
  );

  const monthlyTotal = useMemo(
    () => monthlyExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthlyExpenses],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            This month: {formatCurrency(monthlyTotal)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<a href="/api/export?type=expenses" download />}
          >
            <ArrowDownTrayIcon className="size-3.5" data-icon="inline-start" />
            Export CSV
          </Button>
          <Button
            className="bg-primary-container text-primary-foreground hover:bg-primary-container/90"
            size="sm"
            render={<Link href="/expenses/new" />}
          >
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            New Expense
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ExpenseTable expenses={expenses} />
        </div>
        <CategoryChart expenses={monthlyExpenses} />
      </div>
    </div>
  );
}
```

Note: Adapt this to match the exact JSX from the current `expenses/page.tsx`.
Read the file first and replicate the rendering logic exactly.

- [ ] **Step 2: Update the server page to prefetch + dehydrate**

Replace `src/app/(dashboard)/expenses/page.tsx`:

```typescript
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import { fetchExpenses } from "@/lib/supabase/queries";
import { ExpensesPageClient } from "@/components/expenses/expenses-page-client";

export default async function ExpensesPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  await queryClient.prefetchQuery({
    queryKey: queryKeys.expenses.list(),
    queryFn: () => fetchExpenses(supabase),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ExpensesPageClient />
    </HydrationBoundary>
  );
}
```

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/expenses/page.tsx src/components/expenses/expenses-page-client.tsx
git commit -m "feat: migrate expenses page to React Query cache-first pattern"
```

---

## Task 5: Migrate Contracts & Clients List Pages

Apply the same pattern from Task 4 to the contracts list and clients list pages.

**Files:**

- Modify: `src/app/(dashboard)/contracts/page.tsx`
- Create: `src/components/contracts/contracts-page-client.tsx`
- Modify: `src/app/(dashboard)/clients/page.tsx`
- Create: `src/components/clients/clients-page-client.tsx`

- [ ] **Step 1: Create contracts-page-client.tsx**

Read current `src/app/(dashboard)/contracts/page.tsx`. Create
`src/components/contracts/contracts-page-client.tsx`:

- Add `"use client"` directive
- Import `useQuery` from `@tanstack/react-query`, `createClient` from
  `@/lib/supabase/client`
- Import `queryKeys` from `@/lib/query`, `fetchContractsWithClients` from
  `@/lib/supabase/queries`
- Import `useRealtimeInvalidation` from `@/hooks/use-realtime-invalidation`
- Use
  `useQuery({ queryKey: queryKeys.contracts.list(), queryFn: () => fetchContractsWithClients(supabase) })`
- Call `useRealtimeInvalidation(["contracts"])`
- Move all the rendering JSX from the current page.tsx into this component

- [ ] **Step 2: Update contracts server page**

Replace `src/app/(dashboard)/contracts/page.tsx` with the prefetch+dehydrate
pattern:

- Import `dehydrate, HydrationBoundary` from `@tanstack/react-query`
- Import `getQueryClient, queryKeys` from `@/lib/query`
- Import `createClient` from `@/lib/supabase/server`
- Import `fetchContractsWithClients` from `@/lib/supabase/queries`
- `prefetchQuery` with `queryKeys.contracts.list()`
- Render `<HydrationBoundary><ContractsPageClient /></HydrationBoundary>`

- [ ] **Step 3: Create clients-page-client.tsx**

Read current `src/app/(dashboard)/clients/page.tsx`. Create
`src/components/clients/clients-page-client.tsx`:

- Use
  `useQuery({ queryKey: queryKeys.clients.list(), queryFn: () => fetchClients(supabase) })`
- For payment scores, use a second `useQuery`:
  ```typescript
  const clientIds = (clients ?? []).map((c) => c.id);
  const { data: scores } = useQuery({
    queryKey: queryKeys.clients.scores(clientIds),
    queryFn: () => fetchPaymentScores(supabase, clientIds),
    enabled: clientIds.length > 0,
  });
  ```
- Call `useRealtimeInvalidation(["clients"])`
- Move all rendering JSX from current page.tsx

Note: `fetchPaymentScores` calls `getClientPaymentScores` which internally
queries invoices and demand_letters. On the client side, the Supabase browser
client has the same RLS access, so this works. If `getClientPaymentScores` uses
server-only imports, you'll need to refactor it to accept a SupabaseClient (it
already does based on the current code).

- [ ] **Step 4: Update clients server page**

Replace `src/app/(dashboard)/clients/page.tsx` with prefetch+dehydrate for both
queries.

- [ ] **Step 5: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 6: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/contracts/page.tsx src/components/contracts/contracts-page-client.tsx \
  src/app/\(dashboard\)/clients/page.tsx src/components/clients/clients-page-client.tsx
git commit -m "feat: migrate contracts and clients list pages to React Query"
```

---

## Task 6: Migrate Invoices List & Tasks Pages

**Files:**

- Modify: `src/app/(dashboard)/invoices/page.tsx`
- Create: `src/components/invoices/invoices-page-client.tsx`
- Modify: `src/app/(dashboard)/tasks/page.tsx`
- Modify: `src/components/tasks/tasks-page-client.tsx`

- [ ] **Step 1: Create invoices-page-client.tsx**

Read current `src/app/(dashboard)/invoices/page.tsx`. Create
`src/components/invoices/invoices-page-client.tsx`:

- Use
  `useQuery({ queryKey: queryKeys.invoices.list(), queryFn: () => fetchInvoicesWithClients(supabase) })`
- Call `useRealtimeInvalidation(["invoices"])`
- Move all rendering JSX (invoice table, filters, export button, new invoice
  button)

- [ ] **Step 2: Update invoices server page**

Prefetch+dehydrate pattern with `queryKeys.invoices.list()`.

- [ ] **Step 3: Update tasks page + tasks-page-client.tsx**

The tasks page already has a client component (`TasksPageClient`). Modify:

**`src/app/(dashboard)/tasks/page.tsx`** - Change to prefetch+dehydrate:

```typescript
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchAllProjects,
  fetchTasksWithProjects,
} from "@/lib/supabase/queries";
import { TasksPageClient } from "@/components/tasks/tasks-page-client";
import { RealtimeInvalidator } from "@/components/realtime-invalidator";

export default async function TasksPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.tasks.list(),
      queryFn: () => fetchTasksWithProjects(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.projects.list("all"),
      queryFn: () => fetchAllProjects(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <RealtimeInvalidator tables={["tasks"]} />
      <TasksPageClient />
    </HydrationBoundary>
  );
}
```

**`src/components/tasks/tasks-page-client.tsx`** - Replace the `tasks` and
`projects` props with `useQuery` hooks:

- Remove `tasks` and `projects` props from the component interface
- Add: `const supabase = createClient()`
- Add:
  `const { data: tasks = [] } = useQuery({ queryKey: queryKeys.tasks.list(), queryFn: () => fetchTasksWithProjects(supabase) })`
- Add:
  `const { data: projects = [] } = useQuery({ queryKey: queryKeys.projects.list("all"), queryFn: () => fetchAllProjects(supabase) })`
- Replace `router.refresh()` calls with
  `queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })`
- Import `useQueryClient` from `@tanstack/react-query`

- [ ] **Step 4: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/invoices/page.tsx src/components/invoices/invoices-page-client.tsx \
  src/app/\(dashboard\)/tasks/page.tsx src/components/tasks/tasks-page-client.tsx
git commit -m "feat: migrate invoices list and tasks pages to React Query"
```

---

## Task 7: Migrate Dashboard Page

**Files:**

- Modify: `src/app/(dashboard)/page.tsx`
- Create: `src/components/dashboard/dashboard-page-client.tsx`

The dashboard is the most complex page - 5 parallel queries with computed stats.

- [ ] **Step 1: Create dashboard-page-client.tsx**

Read current `src/app/(dashboard)/page.tsx`. Create
`src/components/dashboard/dashboard-page-client.tsx`:

```typescript
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { endOfMonth, startOfMonth, startOfWeek } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchInvoicesWithClients,
  fetchOverdueInvoices,
  fetchPendingReminderStages,
  fetchSentReminderStages,
  fetchWeeklyTimeEntries,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Button } from "@/components/ui/button";
import { StatCards } from "@/components/dashboard/stat-cards";
import { OverdueList } from "@/components/dashboard/overdue-list";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import {
  PlayIcon,
  PlusIcon,
  ReceiptPercentIcon,
} from "@heroicons/react/24/outline";
import type { ReminderStage } from "@/types";

export function DashboardPageClient() {
  const supabase = createClient();
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString().slice(0, 10);

  const { data: invoices = [] } = useQuery({
    queryKey: queryKeys.invoices.list(),
    queryFn: () => fetchInvoicesWithClients(supabase),
  });

  const { data: overdueInvoices = [] } = useQuery({
    queryKey: queryKeys.invoices.overdue(),
    queryFn: () => fetchOverdueInvoices(supabase),
  });

  const { data: timeEntries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.weekly(weekStartKey),
    queryFn: () => fetchWeeklyTimeEntries(supabase, weekStart),
  });

  const { data: reminderStages = [] } = useQuery({
    queryKey: queryKeys.reminderStages.sent(),
    queryFn: () => fetchSentReminderStages(supabase),
  });

  const { data: pendingStages = [] } = useQuery({
    queryKey: queryKeys.reminderStages.pending(),
    queryFn: () => fetchPendingReminderStages(supabase),
  });

  useRealtimeInvalidation(["invoices", "time_entries", "reminder_stages"]);

  // Compute stats (same logic as current page.tsx)
  const {
    outstanding,
    overdue,
    paidThisMonth,
    hoursThisWeek,
    overdueWithStages,
  } = useMemo(() => {
    const unpaidStatuses = new Set(["sent", "viewed", "overdue"]);
    const outstanding = invoices
      .filter((i) => unpaidStatuses.has(i.status))
      .reduce((sum, i) => sum + i.amount, 0);

    const overdue = overdueInvoices.reduce((sum, i) => sum + i.amount, 0);

    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const paidThisMonth = invoices
      .filter((i) => {
        if (i.status !== "paid" || !i.paid_date) return false;
        const d = new Date(i.paid_date);
        return d >= monthStart && d <= monthEnd;
      })
      .reduce((sum, i) => sum + i.amount, 0);

    const hoursThisWeek = timeEntries.reduce((sum, e) =>
      sum + (e.duration_minutes ?? 0), 0) / 60;

    const reminderMap = new Map<string, ReminderStage>();
    for (const r of reminderStages) {
      if (!reminderMap.has(r.invoice_id)) {
        reminderMap.set(r.invoice_id, r.stage);
      }
    }

    const nextStageMap = new Map<
      string,
      { stage: ReminderStage; scheduled_for: string }
    >();
    for (const r of pendingStages) {
      if (!nextStageMap.has(r.invoice_id)) {
        nextStageMap.set(r.invoice_id, {
          stage: r.stage,
          scheduled_for: r.scheduled_for,
        });
      }
    }

    const overdueWithStages = overdueInvoices.map((inv) => {
      const next = nextStageMap.get(inv.id);
      return {
        ...inv,
        reminder_stage: reminderMap.get(inv.id) ?? null,
        next_stage: next?.stage ?? null,
        next_stage_scheduled: next?.scheduled_for ?? null,
      };
    });

    return {
      outstanding,
      overdue,
      paidThisMonth,
      hoursThisWeek,
      overdueWithStages,
    };
  }, [
    invoices,
    overdueInvoices,
    timeEntries,
    reminderStages,
    pendingStages,
    now,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Your freelance business at a glance
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" render={<Link href="/time" />}>
            <PlayIcon className="size-3.5" data-icon="inline-start" />
            Start Timer
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/expenses/new" />}
          >
            <ReceiptPercentIcon
              className="size-3.5"
              data-icon="inline-start"
            />
            Log Expense
          </Button>
          <Button
            className="bg-primary-container text-primary-foreground hover:bg-primary-container/90"
            size="sm"
            render={<Link href="/invoices/new" />}
          >
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            New Invoice
          </Button>
        </div>
      </div>

      <StatCards
        outstanding={outstanding}
        overdue={overdue}
        overdueCount={overdueInvoices.length}
        paidThisMonth={paidThisMonth}
        hoursThisWeek={hoursThisWeek}
      />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OverdueList invoices={overdueWithStages} />
        </div>
        <ActivityFeed invoices={invoices} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update dashboard server page**

Replace `src/app/(dashboard)/page.tsx`:

```typescript
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import { getQueryClient, queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/server";
import {
  fetchInvoicesWithClients,
  fetchOverdueInvoices,
  fetchPendingReminderStages,
  fetchSentReminderStages,
  fetchWeeklyTimeEntries,
} from "@/lib/supabase/queries";
import { DashboardPageClient } from "@/components/dashboard/dashboard-page-client";

export default async function DashboardPage() {
  const queryClient = getQueryClient();
  const supabase = await createClient();
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString().slice(0, 10);

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.invoices.list(),
      queryFn: () => fetchInvoicesWithClients(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.invoices.overdue(),
      queryFn: () => fetchOverdueInvoices(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.timeEntries.weekly(weekStartKey),
      queryFn: () => fetchWeeklyTimeEntries(supabase, weekStart),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.reminderStages.sent(),
      queryFn: () => fetchSentReminderStages(supabase),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.reminderStages.pending(),
      queryFn: () => fetchPendingReminderStages(supabase),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DashboardPageClient />
    </HydrationBoundary>
  );
}
```

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/page.tsx src/components/dashboard/dashboard-page-client.tsx
git commit -m "feat: migrate dashboard to React Query with 5 prefetched queries"
```

---

## Task 8: Migrate Time & Projects Pages

**Files:**

- Modify: `src/app/(dashboard)/time/page.tsx`
- Create: `src/components/time/time-page-client.tsx`
- Modify: `src/app/(dashboard)/projects/page.tsx`
- Create: `src/components/projects/projects-page-client.tsx`

- [ ] **Step 1: Create time-page-client.tsx**

Read current `src/app/(dashboard)/time/page.tsx`. Create
`src/components/time/time-page-client.tsx`:

- Use 5 `useQuery` hooks: `fetchActiveProjects`,
  `fetchWeeklyTimeEntriesWithTasks`, `fetchRunningTimeEntry`,
  `fetchAllClientNames`, `fetchCurrentProfile`
- Call `useRealtimeInvalidation(["time_entries"])`
- Move rendering logic (TimerWidget, WeeklyView, TimeEntryForm, etc.)
- The component must get `userId` as a prop (passed from server page after auth
  check)

- [ ] **Step 2: Update time server page**

Prefetch all 5 queries, wrap in `<HydrationBoundary>`, render
`<TimePageClient userId={user.id} />`.

- [ ] **Step 3: Create projects-page-client.tsx**

Read current `src/app/(dashboard)/projects/page.tsx`. Create
`src/components/projects/projects-page-client.tsx`:

- Use `useQuery` hooks for: `fetchProjects(status)`, `fetchAllTasksSummary`,
  `fetchAllTimeEntriesSummary`, `fetchCurrentProfile`, `fetchProjectCount`
- Perform the same in-memory aggregation (tasksByProject, hoursByProject) in
  `useMemo`
- Call `useRealtimeInvalidation(["projects", "tasks", "time_entries"])`
- Get `userId` as a prop from the server page

- [ ] **Step 4: Update projects server page**

Prefetch all 5 queries, wrap in `<HydrationBoundary>`.

- [ ] **Step 5: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 6: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/time/ src/components/time/time-page-client.tsx \
  src/app/\(dashboard\)/projects/page.tsx src/components/projects/projects-page-client.tsx
git commit -m "feat: migrate time and projects pages to React Query"
```

---

## Task 9: Migrate Detail Pages

**Files:**

- Modify: `src/app/(dashboard)/invoices/[id]/page.tsx`
- Create: `src/components/invoices/invoice-detail-client.tsx`
- Modify: `src/app/(dashboard)/clients/[id]/page.tsx`
- Create: `src/components/clients/client-detail-client.tsx`
- Modify: `src/app/(dashboard)/contracts/[id]/page.tsx`
- Create: `src/components/contracts/contract-detail-client.tsx`
- Modify: `src/app/(dashboard)/projects/[id]/page.tsx`
- Create: `src/components/projects/project-detail-client.tsx`
- Modify: `src/app/(dashboard)/tasks/[id]/page.tsx`
- Modify: `src/components/tasks/task-detail-client.tsx`

For each detail page, follow the same pattern:

1. Read the current server page.tsx
2. Create (or modify) a client component that uses `useQuery` with the detail
   query function and the entity ID
3. Update the server page to prefetch + dehydrate, passing only the `id` and
   `userId` (for auth-dependent queries) as props

- [ ] **Step 1: Migrate invoices/[id]**

Create `src/components/invoices/invoice-detail-client.tsx`:

- Props: `{ id: string; userId: string }`
- Use 3 `useQuery` hooks: `fetchInvoiceDetail(supabase, id)`,
  `fetchCurrentProfile(supabase, userId)`,
  `fetchInvoiceReminderStages(supabase, id)`
- Call `useRealtimeInvalidation(["invoices", "reminder_stages"])`
- Move the full rendering logic from the current page.tsx (invoice preview,
  timeline, actions, etc.)

Update server page to prefetch 3 queries, render
`<InvoiceDetailClient id={id} userId={user.id} />`.

- [ ] **Step 2: Migrate clients/[id]**

Create `src/components/clients/client-detail-client.tsx`:

- Props: `{ id: string }`
- Use 3 `useQuery` hooks: `fetchClientDetail`, `fetchClientInvoices`,
  `fetchPaymentScores`
- Call `useRealtimeInvalidation(["clients", "invoices"])`

Update server page to prefetch + dehydrate.

- [ ] **Step 3: Migrate contracts/[id]**

Create `src/components/contracts/contract-detail-client.tsx`:

- Props: `{ id: string; userId: string }`
- Use `useQuery` for `fetchContractDetail`
- Call `useRealtimeInvalidation(["contracts"])`

Update server page to prefetch + dehydrate.

- [ ] **Step 4: Migrate projects/[id]**

Create `src/components/projects/project-detail-client.tsx`:

- Props: `{ id: string }`
- Use `useQuery` hooks for: project detail, tasks, time entries, weekly time,
  expenses
- Call
  `useRealtimeInvalidation(["projects", "tasks", "time_entries", "expenses"])`

Update server page to prefetch + dehydrate.

- [ ] **Step 5: Migrate tasks/[id]**

The task detail page already has `task-detail-client.tsx`. Modify it:

- Remove task/projects/timeEntries props
- Add `useQuery` hooks for: `fetchTaskDetail`, `fetchTaskTimeEntries`,
  `fetchProjectNames`
- Get `id` and `userId` as props from the server page

Update server page to prefetch + dehydrate.

- [ ] **Step 6: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 7: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/invoices/ src/app/\(dashboard\)/clients/ \
  src/app/\(dashboard\)/contracts/ src/app/\(dashboard\)/projects/ src/app/\(dashboard\)/tasks/ \
  src/components/invoices/ src/components/clients/ src/components/contracts/ \
  src/components/projects/ src/components/tasks/
git commit -m "feat: migrate all detail pages to React Query"
```

---

## Task 10: Migrate Account & Settings Pages

**Files:**

- Modify: `src/app/(dashboard)/account/page.tsx`
- Modify: `src/components/account/account-content.tsx`
- Modify: `src/app/(dashboard)/settings/page.tsx`
- Modify: `src/components/settings/settings-content.tsx`

- [ ] **Step 1: Migrate account page**

Update `src/app/(dashboard)/account/page.tsx` to prefetch profile, dehydrate,
render `<AccountContent />`.

Modify `src/components/account/account-content.tsx`:

- Replace `profile` prop with
  `useQuery({ queryKey: queryKeys.profiles.current(), queryFn: () => fetchCurrentProfile(supabase, userId) })`
- Get `userId` as prop instead of `profile`

- [ ] **Step 2: Migrate settings page**

Same pattern. Modify `settings-content.tsx` to use `useQuery` for profile.

- Replace any `router.refresh()` call with
  `queryClient.invalidateQueries({ queryKey: queryKeys.profiles.all })`

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/account/ src/app/\(dashboard\)/settings/ \
  src/components/account/ src/components/settings/
git commit -m "feat: migrate account and settings pages to React Query"
```

---

## Task 11: Replace All router.refresh() Calls with invalidateQueries

**Files:** 20 component files with 31 `router.refresh()` calls total.

For each component, the change is:

1. Add `import { useQueryClient } from "@tanstack/react-query"`
2. Add `import { queryKeys } from "@/lib/query"`
3. Add `const queryClient = useQueryClient()` inside the component
4. Replace each `router.refresh()` with the appropriate
   `queryClient.invalidateQueries()` call(s)

- [ ] **Step 1: Replace in invoice components**

| File                                                  | Invalidation Keys                                        |
| ----------------------------------------------------- | -------------------------------------------------------- |
| `src/components/invoices/invoice-actions.tsx`         | `queryKeys.invoices.all`, `queryKeys.reminderStages.all` |
| `src/components/invoices/invoice-form.tsx`            | `queryKeys.invoices.all`                                 |
| `src/components/invoices/invoice-download-button.tsx` | `queryKeys.invoices.all`                                 |
| `src/components/invoices/apply-late-fee-button.tsx`   | `queryKeys.invoices.all`                                 |
| `src/components/invoices/escalation-actions.tsx`      | `queryKeys.invoices.all`, `queryKeys.reminderStages.all` |
| `src/components/invoices/demand-letter-dialog.tsx`    | `queryKeys.invoices.all`, `queryKeys.reminderStages.all` |

For each file: read it, add imports, add `const queryClient = useQueryClient()`,
replace `router.refresh()` with
`queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all })` (and
reminderStages.all where applicable). Remove `useRouter` import if no longer
used.

- [ ] **Step 2: Replace in task components**

| File                                          | Invalidation Keys                                  |
| --------------------------------------------- | -------------------------------------------------- |
| `src/components/tasks/task-sheet.tsx`         | `queryKeys.tasks.all`                              |
| `src/components/tasks/task-list.tsx`          | `queryKeys.tasks.all`, `queryKeys.timeEntries.all` |
| `src/components/tasks/task-card.tsx`          | `queryKeys.tasks.all`                              |
| `src/components/tasks/task-detail-client.tsx` | `queryKeys.tasks.all`, `queryKeys.timeEntries.all` |

- [ ] **Step 3: Replace in contract components**

| File                                                    | Invalidation Keys         |
| ------------------------------------------------------- | ------------------------- |
| `src/components/contracts/contract-send-button.tsx`     | `queryKeys.contracts.all` |
| `src/components/contracts/contract-download-button.tsx` | `queryKeys.contracts.all` |
| `src/components/contracts/contract-status-actions.tsx`  | `queryKeys.contracts.all` |
| `src/components/contracts/signing-options.tsx`          | `queryKeys.contracts.all` |

- [ ] **Step 4: Replace in project components**

| File                                                 | Invalidation Keys        |
| ---------------------------------------------------- | ------------------------ |
| `src/components/projects/project-form.tsx`           | `queryKeys.projects.all` |
| `src/components/projects/project-status-actions.tsx` | `queryKeys.projects.all` |
| `src/components/projects/project-quick-create.tsx`   | `queryKeys.projects.all` |

- [ ] **Step 5: Replace in time/expense/client/settings components**

| File                                                | Invalidation Keys                                        |
| --------------------------------------------------- | -------------------------------------------------------- |
| `src/components/time/timer-widget.tsx`              | `queryKeys.timeEntries.all`                              |
| `src/components/time/time-entry-form.tsx`           | `queryKeys.timeEntries.all`                              |
| `src/components/expenses/expense-form.tsx`          | `queryKeys.expenses.all`                                 |
| `src/components/clients/client-form.tsx`            | `queryKeys.clients.all`                                  |
| `src/components/dashboard/send-reminder-button.tsx` | `queryKeys.invoices.all`, `queryKeys.reminderStages.all` |

- [ ] **Step 6: Verify no router.refresh() remains in mutation components**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
grep -rn "router\.refresh()" src/components/ --include="*.tsx" | grep -v "use-realtime-refresh"
```

Expected: No matches (the old realtime hook still has it, that's fine - removed
in Task 12).

- [ ] **Step 7: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build 2>&1 | tail -10
```

- [ ] **Step 8: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/
git commit -m "feat: replace all router.refresh() with React Query cache invalidation"
```

---

## Task 12: Cleanup - Remove Old Realtime Pattern

**Files:**

- Delete: `src/hooks/use-realtime-refresh.ts`
- Delete: `src/components/realtime-refresher.tsx`

- [ ] **Step 1: Verify no references remain to old files**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
grep -rn "realtime-refresher\|use-realtime-refresh\|RealtimeRefresher\|useRealtimeRefresh" src/ --include="*.tsx" --include="*.ts"
```

If any references remain, update them to use `RealtimeInvalidator` /
`useRealtimeInvalidation` instead.

- [ ] **Step 2: Delete old files**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
rm src/hooks/use-realtime-refresh.ts src/components/realtime-refresher.tsx
```

- [ ] **Step 3: Full build verification**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run build
```

Expected: Build succeeds with zero errors.

- [ ] **Step 4: Run linter**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
pnpm run lint
```

Fix any lint issues related to the migration.

- [ ] **Step 5: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add -A
git commit -m "chore: remove old realtime-refresh pattern, complete React Query migration"
```

---

## Spec Coverage Notes

All requirements from the approved plan are covered:

| Requirement                                      | Task      |
| ------------------------------------------------ | --------- |
| QueryClient factory (server/browser)             | Task 1    |
| Centralized query keys                           | Task 1    |
| QueryProvider in root layout                     | Task 1    |
| Realtime invalidation hook                       | Task 2    |
| Extracted query functions                        | Task 3    |
| Simple list pages (expenses, contracts, clients) | Tasks 4-5 |
| Invoices list + tasks page                       | Task 6    |
| Dashboard (5 queries + computed stats)           | Task 7    |
| Time + projects pages                            | Task 8    |
| All detail pages                                 | Task 9    |
| Account + settings pages                         | Task 10   |
| All 31 router.refresh() replacements             | Task 11   |
| Old pattern cleanup                              | Task 12   |

**Not in scope (noted in plan):** Pagination (separate feature plan needed -
data layer changes beyond caching).
