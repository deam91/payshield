# Promotion Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a stacked promotion card to the sidebar (above bottom nav) that
fetches one active promotion from Supabase and lets users permanently dismiss
it.

**Architecture:** Four sequential tasks - types + query keys first, then
Supabase query functions, then the `PromotionCard` component, then sidebar
wiring. The component is purely presentational; all data lives in the sidebar
query. Dismissal writes to a `promotion_dismissals` join table.

**Tech Stack:** Next.js App Router, Supabase (client-side), React Query
(`@tanstack/react-query`), Framer Motion 12, Tailwind CSS v4, TypeScript

---

### Task 1: Add Promotion type and query keys

**Files:**

- Modify: `src/types/index.ts` (append after last export)
- Modify: `src/lib/query/query-keys.ts` (add `promotions` key)

- [ ] **Step 1: Add `Promotion` interface to `src/types/index.ts`**

Append after the last export in the file:

```typescript
export interface Promotion {
  id: string;
  label: string;
  label_color: "green" | "blue" | "purple";
  title: string;
  description: string;
  cta_text: string;
  cta_url: string;
  active: boolean;
  created_at: string;
}
```

- [ ] **Step 2: Add `promotions` query keys to `src/lib/query/query-keys.ts`**

Add after the `notifications` block (before the closing `} as const`):

```typescript
promotions: {
  active: (userId: string) => ["promotions", "active", userId] as const,
},
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors (or only pre-existing errors unrelated to these files).

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts src/lib/query/query-keys.ts
git commit -m "feat: add Promotion type and query keys"
```

---

### Task 2: Add Supabase query functions

**Files:**

- Modify: `src/lib/supabase/queries.ts` (append two new functions at end of
  file)

- [ ] **Step 1: Add `fetchActivePromotion` and `dismissPromotion` to
      `src/lib/supabase/queries.ts`**

Add the `Promotion` import to the existing import block at the top of the file.
The current import is:

```typescript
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
```

Change to:

```typescript
import type {
  Client,
  Contract,
  Expense,
  Invoice,
  Profile,
  Project,
  Promotion,
  ReminderStage,
  ReminderStageRecord,
  Task,
  TimeEntry,
} from "@/types";
```

Then append these two functions at the very end of
`src/lib/supabase/queries.ts`:

```typescript
// ---------------------------------------------------------------------------
// Promotions
// ---------------------------------------------------------------------------

/**
 * Returns the active promotion if the user has not dismissed it, otherwise null.
 * Checks active=true promotion first, then checks if user already dismissed it.
 */
export async function fetchActivePromotion(
  supabase: SupabaseClient,
  userId: string,
): Promise<Promotion | null> {
  const { data: promotion } = await supabase
    .from("promotions")
    .select("*")
    .eq("active", true)
    .maybeSingle();

  if (!promotion) return null;

  const { data: dismissal } = await supabase
    .from("promotion_dismissals")
    .select("promotion_id")
    .eq("user_id", userId)
    .eq("promotion_id", promotion.id)
    .maybeSingle();

  return dismissal ? null : (promotion as Promotion);
}

/** Records that a user dismissed a promotion. Idempotent - safe to call multiple times. */
export async function dismissPromotion(
  supabase: SupabaseClient,
  userId: string,
  promotionId: string,
): Promise<void> {
  await supabase
    .from("promotion_dismissals")
    .upsert({ user_id: userId, promotion_id: promotionId });
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/supabase/queries.ts
git commit -m "feat: add fetchActivePromotion and dismissPromotion query functions"
```

---

### Task 3: Build PromotionCard component

**Files:**

- Create: `src/components/layout/promotion-card.tsx`

- [ ] **Step 1: Create `src/components/layout/promotion-card.tsx`**

```typescript
"use client";

import type { Promotion } from "@/types";
import { duration, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowTopRightOnSquareIcon,
  XMarkIcon,
} from "@heroicons/react/16/solid";

interface PromotionCardProps {
  promotion: Promotion;
  onDismiss: () => void;
}

const labelStyles: Record<Promotion["label_color"], string> = {
  green: "bg-green-400/10 text-green-400 border-green-400/25",
  blue: "bg-blue-400/10 text-blue-400 border-blue-400/25",
  purple: "bg-purple-400/10 text-purple-400 border-purple-400/25",
};

export function PromotionCard({ promotion, onDismiss }: PromotionCardProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced
        ? { opacity: 0 }
        : { opacity: 0, y: -8, scale: 0.96 }}
      transition={prefersReduced
        ? { duration: 0 }
        : { duration: duration.fast, ease: easing.smoothIn }}
      className="relative"
      style={{ height: 148 }}
    >
      {/* Decorative back card 2 (furthest) */}
      <div
        className="absolute inset-x-2.5 top-4 rounded-2xl border border-white/5 bg-accent"
        style={{
          height: 124,
          transform: "scale(0.86)",
          transformOrigin: "top center",
        }}
      />

      {/* Decorative back card 1 (middle) */}
      <div
        className="absolute inset-x-1 top-2 rounded-2xl border border-white/[0.07] bg-accent/80"
        style={{
          height: 126,
          transform: "scale(0.93)",
          transformOrigin: "top center",
        }}
      />

      {/* Front card */}
      <div className="absolute inset-0 flex flex-col gap-2 rounded-2xl border border-white/10 bg-sidebar-accent p-3.5 shadow-lg shadow-black/30">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide",
              labelStyles[promotion.label_color],
            )}
          >
            {promotion.label}
          </span>
          <button
            onClick={onDismiss}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Dismiss promotion"
          >
            <XMarkIcon className="size-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-1 min-h-0">
          <p className="text-sm font-semibold leading-snug text-foreground">
            {promotion.title}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
            {promotion.description}
          </p>
        </div>

        {/* CTA */}
        <Link
          href={promotion.cta_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-background"
        >
          {promotion.cta_text}
          <ArrowTopRightOnSquareIcon className="size-3" />
        </Link>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/promotion-card.tsx
git commit -m "feat: add PromotionCard component with scale stack and dismiss animation"
```

---

### Task 4: Wire PromotionCard into the sidebar

**Files:**

- Modify: `src/components/layout/sidebar.tsx`

The sidebar currently imports from framer-motion (`motion`) but not
`AnimatePresence`. It uses `useQuery` from `@tanstack/react-query`, `queryKeys`
from `@/lib/query`, `createClient` from `@/lib/supabase/client`, and
`fetchOverdueInvoices`, `fetchPendingTasksCount` from `@/lib/supabase/queries`.

- [ ] **Step 1: Add new imports to `src/components/layout/sidebar.tsx`**

Find the existing framer-motion import:

```typescript
import { motion } from "framer-motion";
```

Replace with:

```typescript
import { AnimatePresence, motion } from "framer-motion";
```

Find the existing queries import:

```typescript
import {
  fetchOverdueInvoices,
  fetchPendingTasksCount,
} from "@/lib/supabase/queries";
```

Replace with:

```typescript
import {
  dismissPromotion,
  fetchActivePromotion,
  fetchOverdueInvoices,
  fetchPendingTasksCount,
} from "@/lib/supabase/queries";
```

Add the PromotionCard import after the existing layout imports:

```typescript
import { PromotionCard } from "./promotion-card";
```

- [ ] **Step 2: Add promotion query and dismiss mutation inside the `Sidebar`
      component**

The `Sidebar` component currently has:

```typescript
export function Sidebar({ profile }: SidebarProps) {
  const pathname = usePathname();
  const { prefersReduced } = useReducedMotion();
  const supabase = createClient();

  const { data: overdueInvoices } = useQuery({ ... });
  const { data: pendingCount } = useQuery({ ... });

  useRealtimeInvalidation(["invoices", "tasks"]);
```

Add the promotion query and dismiss handler after the existing `useQuery` calls
and before `useRealtimeInvalidation`:

```typescript
const queryClient = useQueryClient();

const { data: promotion } = useQuery({
  queryKey: queryKeys.promotions.active(profile?.id ?? ""),
  queryFn: () => profile ? fetchActivePromotion(supabase, profile.id) : null,
  enabled: !!profile,
});

async function handleDismiss() {
  if (!profile || !promotion) return;
  await dismissPromotion(supabase, profile.id, promotion.id);
  queryClient.invalidateQueries({
    queryKey: queryKeys.promotions.active(profile.id),
  });
}
```

Note: `useQueryClient` must be imported. Add it to the existing
`@tanstack/react-query` import:

Find:

```typescript
import { useQuery } from "@tanstack/react-query";
```

Replace with:

```typescript
import { useQuery, useQueryClient } from "@tanstack/react-query";
```

- [ ] **Step 3: Render `PromotionCard` between Zone 3 and Zone 4**

Find the section in the sidebar JSX:

```tsx
{/* Zone 4 - Bottom nav */}
<nav className="px-3 py-4 border-t border-border space-y-1">
```

Insert before it:

```tsx
{/* Promotion card */}
<AnimatePresence>
  {promotion && (
    <div className="px-3 pb-2">
      <PromotionCard promotion={promotion} onDismiss={handleDismiss} />
    </div>
  )}
</AnimatePresence>;
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no new errors.

- [ ] **Step 5: Visual smoke test**

Run `npm run dev`, open the app. With no promotion in DB the sidebar should look
exactly as before. To test with a promotion, insert a row directly in Supabase:

```sql
insert into promotions (label, label_color, title, description, cta_text, cta_url, active)
values ('New', 'green', 'Partners affiliate program', 'Run your own affiliate program with zero overhead', 'Try it out', 'https://example.com', true);
```

Expected: stacked card appears above Settings/Help. Clicking X dismisses it with
a fade+slide animation. Refreshing the page should not show it again for the
same user.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/sidebar.tsx
git commit -m "feat: wire PromotionCard into sidebar with dismiss mutation"
```

---

## Database Setup

Before testing, create the two tables in Supabase SQL editor:

```sql
create table promotions (
  id uuid primary key default gen_random_uuid(),
  label text not null default 'New',
  label_color text not null default 'green',
  title text not null,
  description text not null,
  cta_text text not null,
  cta_url text not null,
  active boolean not null default false,
  created_at timestamptz default now()
);

create table promotion_dismissals (
  user_id uuid references auth.users(id) on delete cascade,
  promotion_id uuid references promotions(id) on delete cascade,
  dismissed_at timestamptz default now(),
  primary key (user_id, promotion_id)
);

-- RLS
alter table promotions enable row level security;
create policy "Promotions readable by authenticated users"
  on promotions for select to authenticated using (true);

alter table promotion_dismissals enable row level security;
create policy "Users manage their own dismissals"
  on promotion_dismissals for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

> **Note:** The implementer should run these SQL statements in the Supabase
> dashboard SQL editor before Task 2 or Task 4 testing. The queries will error
> at runtime if tables don't exist.
