# UI Polish: Cards, Bento Settings, Button Contrast, Sidebar Icons, Topbar Slim, Pro Meter

## Context

The app's UI needs a visual coherence pass. Cards lack consistent borders, the
settings page is a narrow single column that wastes screen space,
primary-container buttons have invisible text in dark mode, the topbar holds
only two icons that belong in the sidebar, and the usage meter ignores Pro users
entirely.

---

## 1. Card Border Consistency

**Problem:** Mixed border approaches - Card component uses
`ring-1 ring-foreground/10`, settings sections use `border`, dashboard stat
cards use custom inline styles.

**Fix:** Normalize to `border` on all card-like containers. Settings sections
already use `rounded-xl border bg-card p-6` - this becomes the standard.
Dashboard stat cards and any other custom card styling should adopt the same
border token.

**Files:**

- `src/components/ui/card.tsx` - replace `ring-1 ring-foreground/10` with
  `border`
- `src/components/dashboard/dashboard-page-client.tsx` - stat cards: ensure
  `border` is present
- Audit other pages for card-like containers missing `border`

---

## 2. Settings Bento Grid (3-Column)

**Layout:** `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`

```
┌──────────────────────┬───────────┐
│                      │           │
│  Profile (col-span-2)│  Subscr.  │
│  2-col form inside   │           │
│                      │           │
├────────┬─────────────┼───────────┤
│Late Fee│ AI Assistant │E-Signature│
│        │             │           │
└────────┴─────────────┴───────────┘
```

- Remove `max-w-2xl mx-auto` wrapper - use full page width with grid
- Profile section: `lg:col-span-2`. Form fields arranged in 2 internal columns
  (display name + business name side by side, address + city side by side,
  country + phone side by side, tax ID alone)
- Subscription: single column, self-contained
- Bottom row: Late Fees, AI Assistant, E-Signature - each 1 column
- On `md:` (2 columns): Profile spans 2, rest flow naturally
- On mobile: single column, all sections stack

**File:** `src/components/settings/settings-content.tsx`

---

## 3. Button Contrast Fix (Dark Mode)

**Problem:** `bg-primary-container text-primary-foreground` in dark mode =
`#3d3f8f` background + `#1a1a2e` text. Near-zero contrast.

**Fix:** Add `--on-primary-container` CSS variable:

- Light: `#ffffff`
- Dark: `#ffffff`

Create a Tailwind utility `text-on-primary-container` or reference via
`text-[var(--on-primary-container)]`. Update all buttons using
`bg-primary-container text-primary-foreground` to use
`text-on-primary-container` instead.

**Files:**

- `src/app/globals.css` - add `--on-primary-container` in both themes
- `src/components/settings/settings-content.tsx` - Save Changes button, Upgrade
  to Pro button, Pro badge
- Grep for other `bg-primary-container text-primary-foreground` usages and fix

---

## 4. Sidebar Icon Row

Move `ThemeToggle` and `NotificationDropdown` from topbar to sidebar.

**Position:** New row at the very top of the sidebar, right-aligned. Compact
icon buttons.

```tsx
{/* Utility icons - top of sidebar */}
<div className="flex justify-end gap-1 px-3 pt-3">
  <ThemeToggle />
  <NotificationDropdown />
</div>;
```

Reduce the padding below this row so the profile header sits close underneath
(`pt-1` instead of `pt-3` on the profile wrapper).

**Files:**

- `src/components/layout/sidebar.tsx` - add utility row, import ThemeToggle +
  NotificationDropdown
- `src/components/layout/topbar.tsx` - remove ThemeToggle +
  NotificationDropdown, leave empty shell

---

## 5. Topbar Slimming

Once icons are removed, the topbar becomes an empty spacer.

- Reduce height: `h-16` → `h-10`
- Remove `sticky top-0 z-20` - no longer needed since it's empty
- Remove `backdrop-blur-md` - no content to blur behind
- Keep the background to maintain the visual separation
- The `ml-4 rounded-tl-2xl border-t border-l` wrapper on the content area
  stays - this gives the nice inset panel feel

**File:** `src/components/layout/topbar.tsx`

---

## 6. Usage Meter for Pro Users

Currently returns `null` for Pro users. Change to show a monthly activity
summary.

**Free tier (unchanged):**

- Progress bars with limits (e.g., "2 / 3")
- Color-coded bars (primary, amber, destructive)
- "Upgrade to Pro" CTA

**Pro tier (new):**

- "This month" label header (text-[10px] uppercase tracking-wide
  text-muted-foreground font-semibold)
- 4 rows: resource label + count, no progress bar, no limit denominator
- No CTA button
- Same container styling (`rounded-xl bg-accent/50 p-3`)

**Data:** `fetchUsageCounts` already returns the counts. The tier query
(`fetchUserTier`) already exists. The component just needs to render differently
based on tier - no new queries needed.

**File:** `src/components/layout/usage-meter.tsx`

---

## Files Summary

| File                                                 | Change                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------- |
| `src/app/globals.css`                                | Add `--on-primary-container` variable                           |
| `src/components/ui/card.tsx`                         | Replace ring with border                                        |
| `src/components/settings/settings-content.tsx`       | Bento grid layout, fix button text color                        |
| `src/components/settings/ai-assistant-section.tsx`   | Ensure works in grid context (already self-contained)           |
| `src/components/layout/sidebar.tsx`                  | Add icon utility row, import ThemeToggle + NotificationDropdown |
| `src/components/layout/topbar.tsx`                   | Remove icons, slim down height                                  |
| `src/components/layout/usage-meter.tsx`              | Pro tier rendering                                              |
| `src/components/dashboard/dashboard-page-client.tsx` | Ensure stat cards have consistent border                        |

---

## Verification

1. **Dark mode button contrast:** Toggle to dark mode → Settings → "Save
   Changes" button text should be white/legible
2. **Settings bento layout:** Open `/settings` at desktop width → 3-column grid.
   Resize to tablet → 2 columns. Mobile → single column
3. **Sidebar icons:** Theme toggle and notification bell appear top-right of
   sidebar. Clicking them works as before (theme transition animation,
   notification dropdown)
4. **Topbar:** Visually thinner, no icons, still provides visual separation
5. **Card borders:** Spot-check dashboard stat cards, invoices table wrapper,
   settings sections, client detail cards - all should have visible border
6. **Usage meter (Free):** Same as before - progress bars, limits, upgrade CTA
7. **Usage meter (Pro):** Shows "This month" + 4 count rows, no bars, no CTA
