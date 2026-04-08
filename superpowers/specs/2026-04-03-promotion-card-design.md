# Promotion Card Design

## Goal

Add a stacked promotion card to the sidebar, positioned between the main nav and
the bottom nav separator. One active promotion is shown at a time. Users can
dismiss it permanently (stored in DB). The card uses a scale-stack visual with 2
decorative cards behind the front card for depth.

## Database Schema

Two new tables:

```sql
-- One row per promotion; only one should have active=true at a time
create table promotions (
  id uuid primary key default gen_random_uuid(),
  label text not null default 'New',
  label_color text not null default 'green', -- 'green' | 'blue' | 'purple'
  title text not null,
  description text not null,
  cta_text text not null,
  cta_url text not null,
  active boolean not null default false,
  created_at timestamptz default now()
);

-- Per-user dismissal log
create table promotion_dismissals (
  user_id uuid references auth.users(id) on delete cascade,
  promotion_id uuid references promotions(id) on delete cascade,
  dismissed_at timestamptz default now(),
  primary key (user_id, promotion_id)
);
```

RLS: `promotions` readable by authenticated users; `promotion_dismissals`
readable/insertable by the row's own `user_id`.

## Data Fetching

New query function in `src/lib/supabase/queries.ts`:

```typescript
export async function fetchActivePromotion(
  supabase: SupabaseClient,
  userId: string,
): Promise<Promotion | null> {
  // 1. Get active promotion
  const { data: promotion } = await supabase
    .from("promotions")
    .select("*")
    .eq("active", true)
    .single();

  if (!promotion) return null;

  // 2. Check if this user dismissed it
  const { data: dismissal } = await supabase
    .from("promotion_dismissals")
    .select("promotion_id")
    .eq("user_id", userId)
    .eq("promotion_id", promotion.id)
    .maybeSingle();

  return dismissal ? null : promotion;
}

export async function dismissPromotion(
  supabase: SupabaseClient,
  userId: string,
  promotionId: string,
): Promise<void> {
  await supabase
    .from("promotion_dismissals")
    .insert({ user_id: userId, promotion_id: promotionId });
}
```

New query key in `src/lib/query/query-keys.ts`:

```typescript
promotions: {
  active: (userId: string) => ["promotions", "active", userId] as const,
}
```

## Types

Add to `src/types/index.ts`:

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

## Component

New file: `src/components/layout/promotion-card.tsx`

- Receives `promotion: Promotion` and `onDismiss: () => void`
- **Scale stack:** 2 absolutely-positioned decorative divs behind the front card
  (CSS only, no data)
  - Card 3: `scale(0.86)`, `top: 16px`, `left/right: 10px`, opacity faint
  - Card 2: `scale(0.93)`, `top: 8px`, `left/right: 5px`
  - Front card: `top: 0`, full width, real content
- Container height: `148px` to accommodate the stack offset
- **Front card content:**
  - Badge: `label` text, color driven by `label_color` (`green` →
    `text-green-400 bg-green-400/10 border-green-400/25`)
  - Dismiss X button (top-right): calls `onDismiss`
  - Title: `text-sm font-semibold`
  - Description: `text-xs text-muted-foreground`
  - CTA: `<a href={cta_url} target="_blank">` with arrow icon, styled as a ghost
    small button
- **Animations:** wrap in `AnimatePresence`; exit animation:
  `opacity: 0, y: -8, scale: 0.96` over 200ms using `easing.smoothIn` from
  `src/lib/motion.ts`
- Uses `useReducedMotion` hook - if `prefersReduced`, skip animation

## Sidebar Integration

Modify `src/components/layout/sidebar.tsx`:

1. Add query:

```typescript
const { data: promotion } = useQuery({
  queryKey: queryKeys.promotions.active(profile?.id ?? ""),
  queryFn: () => profile ? fetchActivePromotion(supabase, profile.id) : null,
  enabled: !!profile,
});
```

2. Add dismiss mutation using `useMutation` from React Query that calls
   `dismissPromotion` and invalidates the promotion query on success.

3. Render `<PromotionCard>` between Zone 3 (main nav `flex-1`) and Zone 4
   (bottom nav with `border-t`), wrapped in `AnimatePresence`. Show only if
   `promotion` is defined.

Placement in JSX:

```tsx
{/* Zone 3 - Main nav */}
<nav className="flex-1 px-3 py-4 ...">...</nav>;

{/* Promotion card */}
<AnimatePresence>
  {promotion && (
    <div className="px-3 pb-3">
      <PromotionCard promotion={promotion} onDismiss={handleDismiss} />
    </div>
  )}
</AnimatePresence>;

{/* Zone 4 - Bottom nav */}
<nav className="px-3 py-4 border-t border-border ...">...</nav>;
```

## Files

| Action | File                                       |
| ------ | ------------------------------------------ |
| Create | `src/components/layout/promotion-card.tsx` |
| Modify | `src/components/layout/sidebar.tsx`        |
| Modify | `src/lib/supabase/queries.ts`              |
| Modify | `src/lib/query/query-keys.ts`              |
| Modify | `src/types/index.ts` (add Promotion type)  |

## Out of Scope

- Admin UI for managing promotions (insert directly via Supabase dashboard)
- Multiple simultaneous promotions
- Click-through tracking / analytics
- Realtime subscription for promotions (not needed - fetched on load)
