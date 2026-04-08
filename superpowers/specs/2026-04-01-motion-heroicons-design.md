# PayShield Motion System & Heroicons Migration

**Date:** 2026-04-01 **Status:** Approved **Scope:** App-wide animation system +
icon library migration

---

## Overview

Add a comprehensive motion layer to PayShield using Framer Motion with a
centralized motion system. Simultaneously migrate all icons from Lucide React to
Heroicons. The motion personality is **Smooth & Polished** - medium-speed
transitions (200-400ms) with gentle easing, staggered reveals, and smooth page
transitions. Think Apple, Notion.

### Decisions

- **Animation library:** Framer Motion (`motion`)
- **Architecture:** Centralized motion system with shared config + reusable
  animated wrapper components
- **Accessibility:** Respect `prefers-reduced-motion` from the start
- **Icon library:** Heroicons - Outline for general UI, Solid for
  active/emphasis states, Mini for compact UI
- **Icon transitions:** Animated icon swaps and hover effects included in scope

---

## 1. Motion System Foundation

### 1.1 Central Config (`lib/motion.ts`)

**Easing curves:**

| Name        | Value                                             | Use                   |
| ----------- | ------------------------------------------------- | --------------------- |
| `smooth`    | `[0.25, 0.1, 0.25, 1.0]`                          | General purpose       |
| `smoothOut` | `[0, 0, 0.25, 1.0]`                               | Exits                 |
| `smoothIn`  | `[0.25, 0, 1.0, 1.0]`                             | Entrances             |
| `spring`    | `{ type: "spring", stiffness: 300, damping: 30 }` | Physical interactions |

**Durations:**

| Name      | Value   | Use                               |
| --------- | ------- | --------------------------------- |
| `fast`    | `0.15s` | Micro-interactions (hover, press) |
| `normal`  | `0.25s` | Standard transitions              |
| `slow`    | `0.4s`  | Page transitions, large reveals   |
| `stagger` | `0.06s` | Delay between staggered children  |

**Shared variants:**

| Variant            | Animation                  | Use                        |
| ------------------ | -------------------------- | -------------------------- |
| `fadeIn`           | opacity 0→1                | General fade entrance      |
| `fadeOut`          | opacity 1→0                | General fade exit          |
| `slideUp`          | y: 12→0, opacity 0→1       | Primary content entrance   |
| `slideDown`        | y: -12→0, opacity 0→1      | Dropdown-style entrance    |
| `slideInRight`     | x: 16→0, opacity 0→1       | Side panel content, nav    |
| `slideInLeft`      | x: -16→0, opacity 0→1      | Activity feed items        |
| `scaleIn`          | scale: 0.96→1, opacity 0→1 | Modals, badges, emphasis   |
| `staggerContainer` | orchestrates children      | Parent for staggered lists |
| `listItem`         | slideUp variant            | Child items in stagger     |

### 1.2 Reduced Motion Hook (`hooks/use-reduced-motion.ts`)

Wraps Framer Motion's `useReducedMotion()`. Returns a helper that resolves
animation props to static values (no movement, instant opacity) when the user's
OS has reduced motion enabled. Used inside wrapper components so individual
consumers never need to handle this.

### 1.3 Animated Wrapper Components (`components/ui/motion/`)

| Component          | Props                                            | Behavior                                                                                            |
| ------------------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `<FadeIn>`         | `delay`, `duration`                              | Fades children in on mount                                                                          |
| `<SlideIn>`        | `from` (up/down/left/right), `delay`, `distance` | Slides from a direction                                                                             |
| `<StaggerList>`    | `stagger`, `delay`                               | Wraps a list, staggers children entrance                                                            |
| `<PageTransition>` | -                                                | Wraps page content with fade+slideUp, used in layouts                                               |
| `<AnimatedCard>`   | -                                                | Card with hover lift + subtle shadow transition                                                     |
| `<CountUp>`        | `from`, `to`, `duration`, `format`               | Animates a number from start to target value. `format` accepts a function (e.g. currency formatter) |

All wrappers:

- Render as `motion.div` (configurable via `as` prop)
- Pass through `className` and other HTML props
- Collapse to instant/static render when reduced motion is active

---

## 2. Page Transitions & Layout Shell

### 2.1 Dashboard Layout (`/(dashboard)/layout.tsx`)

Wrap the main content area with `<PageTransition>` keyed by the current
pathname. Since Next.js App Router doesn't natively support `AnimatePresence`
across route changes (components unmount before exit animations can run), the
approach is: use a `<PageTransition>` wrapper that applies an entrance animation
(fade + slideUp, opacity 0→1, y: 8→0, ~0.3s) on mount. No exit animation on
route change - the entrance of the new page is sufficient for the smooth feel.
Sidebar and topbar remain static - only the content area animates.

### 2.2 Sidebar (`components/layout/sidebar.tsx`)

- **Nav item hover:** background-color transition (0.15s) with refined smooth
  easing
- **Active indicator:** `motion.div` with `layoutId="nav-indicator"` that slides
  between the active nav item using shared layout animation. Smooth vertical
  slide instead of instant highlight swap.
- **Icon hover:** gentle scale(1.02) + color shift
- **Upgrade section:** subtle pulse on the progress bar when near limit

### 2.3 Topbar (`components/layout/topbar.tsx`)

- **Notification bell:** wiggle animation on new notifications (rotate
  -10°→10°→0°, spring). See Section 9 for details.
- **User menu dropdown:** improved popover animation (see Section 5)
- **Search command palette:** scaleIn from center (scale 0.96→1, opacity, 0.2s)

### 2.4 Mobile Sidebar

- Slide in from left with overlay fade (x: -100%→0, 0.3s smooth easing)
- Content beneath: subtle scale-down (1→0.98) + dim overlay for depth

---

## 3. Dashboard Animations

### 3.1 Load Sequence (staggered reveal, top to bottom)

| Step | Element             | Animation            | Timing                |
| ---- | ------------------- | -------------------- | --------------------- |
| 1    | Stat cards (4)      | slideUp + fadeIn     | Stagger 60ms apart    |
| 2    | Stat numbers        | CountUp (0→value)    | 0.5s after card lands |
| 3    | Trend badges        | scaleIn (1→1.05→1)   | After count finishes  |
| 4    | Overdue list rows   | slideUp + fadeIn     | Stagger 60ms apart    |
| 5    | Activity feed items | slideInLeft + fadeIn | Stagger 60ms apart    |

### 3.2 Interaction Animations

- **Stat card hover:** translateY(-2px) + subtle shadow elevation (0.2s smooth)
- **Overdue row hover:** background color shift + action buttons fadeIn from
  right (0.15s)
- **Send reminder button:** press scale(0.97) → spring back; loading: spinner
  fadeIn + text fadeOut; success: checkmark scaleIn + green flash
- **Overdue ping:** keep existing `animate-ping` on badge + add subtle glow
  pulse on card border (continuous, 2s loop)
- **Real-time update:** new activity items slideInLeft; updated stat values
  morph with CountUp
- **Empty states:** illustration + text fadeIn + gentle slideUp; CTA button
  delayed scaleIn (0.3s after text)

---

## 4. Lists, Tables & Data Views

Applies to: invoices, clients, contracts, projects, expenses - all table/list
views.

**Default page size: 10 items.** Page size is configurable but all lists default
to 10 rows per page with pagination.

### 4.1 Page Entry

- Section header (title + action button) fades in first
- Filter/search bar: slideDown (0.15s delay)
- Table rows: stagger slideUp (60ms apart) - all 10 rows on the page animate
  since this matches the stagger limit

### 4.2 Table Row Interactions

- **Hover:** background color shift (0.15s) + action buttons fadeIn from right
- **Status badge change:** color cross-fade + subtle scale pulse (1→1.05→1,
  0.3s)
- **Row deletion:** AnimatePresence exit - fadeOut + height collapse (0.25s),
  rows below slide up via layout animation

### 4.3 Empty States

- Illustration + message: fadeIn + slideUp
- CTA button: delayed scaleIn (0.2s after text)

### 4.4 Sorting & Filtering

- Filter change: existing rows fadeOut (0.15s), new results stagger slideUp
- Layout animation on table body for smooth reorder on sort change

### 4.5 Pagination

All lists use paginated display (default 10 items, configurable page size).
Pagination controls appear below the table.

- **Page change:** current rows fadeOut (0.15s), new page rows stagger slideUp
  (60ms apart)
- **Pagination controls:** Previous/Next buttons + page number indicators.
  Active page number uses scaleIn when switching.
- **Skeleton loading:** subtle pulse animation on 10 placeholder rows while
  fetching next page
- **Page size selector:** dropdown to change items per page (10, 25, 50).
  Changing triggers same fadeOut → stagger-in transition.

### 4.6 Detail Pages (invoice/[id], client/[id], etc.)

- Content sections: stagger top-to-bottom (same pattern as dashboard)
- Back button / breadcrumb: static (no animation - anchor point)
- Status badge: scaleIn with slight delay
- Action buttons group: stagger fadeIn from right

---

## 5. Modals, Sheets, Popovers & Overlays

Replaces current Tailwind data-attribute animations with Framer Motion +
AnimatePresence for proper exit animations.

### 5.1 Dialog/Modal

- **Backdrop:** fadeIn (opacity 0→0.5, 0.2s)
- **Content:** scaleIn from center (scale 0.95→1, opacity 0→1, 0.25s smooth)
- **Exit:** reverse - scale down + fadeOut, backdrop fades (0.2s)
- Wrap with AnimatePresence for clean unmount

### 5.2 Sheet/Side Panel

- **Backdrop:** fadeIn (0.2s)
- **Panel:** slideInRight (x: 100%→0, 0.3s smooth) with slight opacity fade
- **Exit:** slideOut + fadeOut (0.25s smoothOut)
- **Content inside:** staggered fadeIn of sections (0.06s apart, 0.1s initial
  delay after panel lands)

### 5.3 Popovers

- **Enter:** scaleIn from anchor point (scale 0.95→1, opacity, 0.15s)
- **Exit:** scale down + fadeOut (0.12s)
- Origin matches trigger position

### 5.4 Dropdown Menus

- **Enter:** slideDown + fadeIn from trigger (y: -4→0, opacity, 0.15s)
- **Menu items:** micro-stagger (30ms apart)
- **Item hover:** background color shift (0.1s)
- **Exit:** fadeOut only (0.1s, no slide - exits should feel snappy)

### 5.5 Toast Notifications (Sonner)

- Keep Sonner's built-in animations, align easing/duration with motion config
- Success: green accent slide-in from bottom-right
- Error: red accent with subtle shake (x: -4→4→-2→2→0, 0.3s)

---

## 6. Forms & Interactive Elements

Applies to all forms: invoices, clients, contracts, projects, tasks, time
entries, expenses.

### 6.1 Form Entry

- Form sections stagger in (slideUp, 60ms apart) - groups animate as a unit
- Labels and inputs within a section appear together (no per-field stagger)

### 6.2 Line Item Editor (invoice form)

- **Add row:** slides in from below + expands height (layout animation, 0.25s)
- **Remove row:** AnimatePresence exit - fadeOut + height collapse, rows below
  slide up
- **Reorder:** layout animation handles smooth position swap

### 6.3 Validation & Errors

- **Error message:** slideDown + fadeIn below field (y: -4→0, opacity, 0.2s)
- **Error border:** color transition on input (0.15s)
- **Error clear:** fadeOut (0.15s)

### 6.4 Buttons

- **Press:** scale(0.97) with spring return (0.1s)
- **Loading:** text cross-fades to spinner (opacity swap, 0.15s)
- **Success:** spinner → checkmark with scaleIn (0.2s), optional green
  background flash
- **Disabled:** opacity transition (0.15s)

### 6.5 Tabs

- **Line variant:** animated underline indicator using `motion.div` with
  `layoutId` - slides smoothly between tabs
- **Tab content:** fadeIn + subtle slideUp on panel switch (0.2s),
  AnimatePresence with `mode="wait"`

### 6.6 Accordion

- Upgrade from CSS `animate-accordion-down` to Framer Motion height animation
  (`height: 0` → `height: "auto"`, 0.3s smooth)
- Chevron icon: smooth 180° rotation (0.25s)

### 6.7 Checkboxes & Toggles

- **Check:** scale spring (0→1.1→1) on checkmark icon
- **Toggle:** thumb slides with spring physics, background color cross-fades

---

## 7. Task Board & Kanban

### 7.1 Board Entry

- Column headers ("To Do", "In Progress", "Done") stagger in left to right
  (slideInRight, 80ms apart)
- Cards within each column stagger in (slideUp, 50ms apart, starts after column
  header lands)

### 7.2 Card Interactions

- **Hover:** lift with translateY(-2px) + shadow elevation (0.2s smooth)
- **Press/click:** scale(0.98) spring for tactile feedback
- **Opening task sheet:** card subtly scales down (0.98) as sheet slides in from
  right

### 7.3 Drag & Drop

Implement drag and drop for tasks between columns.

- **Pick up:** card scales to 1.03 + stronger shadow + slight rotation (2°) for
  "lifted" feel
- **Dragging:** card follows cursor with spring physics (slight lag for organic
  feel)
- **Drop zones:** gentle pulse/highlight on valid columns when dragging over
- **Drop:** card springs into new position with layout animation
- **Other cards:** reflow smoothly using Framer Motion's `layout` prop
- **Cancel (drop outside):** card springs back to original position

Implementation: Use `@dnd-kit` (`@dnd-kit/core` + `@dnd-kit/sortable`) for the
drag interaction logic (hit detection, column assignment, sortable ordering)
combined with Framer Motion `layout` animations for smooth visual reflow.
`@dnd-kit` handles the complex multi-container drag semantics reliably; Framer
Motion handles the visual polish (lift effect, spring settle, card reflow).

### 7.4 Status Changes

- Moving a task between columns (without drag): card fades out of old column,
  appears in new column with slideUp + scaleIn
- Status badge: color morph transition (0.25s)

### 7.5 Empty Column

- "No tasks" placeholder: fadeIn with subtle float
- First card added: placeholder fades out, card slides in

---

## 8. Time Tracking & Expenses

### 8.1 Timer Widget

- **Start:** digits fadeIn with scaleIn, green pulse on "running" indicator
- **Running:** colon blinks (opacity 1→0.4→1, 1s loop); digits morph smoothly on
  tick (CountUp-style per digit)
- **Stop:** digits freeze, red flash on stop button, entry slides down into time
  log

### 8.2 Time Entry List / Weekly View

- Standard list stagger pattern (Section 4)
- Weekly view bars: animate width from 0→actual (0.4s smooth, staggered per day)
- Day bar hover: tooltip fadeIn with hour count

### 8.3 Expense Table

- Standard table pattern (Section 4)
- Category chart: bars grow from bottom / pie slices sweep clockwise (0.5s
  total, staggered segments)

### 8.4 Expense Form

- Standard form pattern (Section 6)
- Receipt upload: drop zone border pulses on dragover, file thumbnail scaleIn
  after upload

---

## 9. Notifications & Real-time

### 9.1 Notification Bell

- New notification: bell wiggle (rotate 0°→-12°→12°→-6°→6°→0°, 0.4s spring)
- Unread badge: scaleIn spring (0→1.1→1) when count changes, CountUp on number

### 9.2 Notification Dropdown

- Popover pattern from Section 5
- Notifications stagger in (slideInLeft, 40ms apart)
- Mark as read: background cross-fade, unread dot scales to 0
- New notification while open: slides in from top, pushes others down with
  layout animation

### 9.3 Real-time Data Updates (Supabase)

When data changes arrive via realtime subscription:

- **New row:** slides in at top with highlight flash (background pulse)
- **Updated value:** number/text cross-fades to new value
- **Removed item:** AnimatePresence exit (fadeOut + height collapse)

---

## 10. Heroicons Migration

### 10.1 Style Rules

| Heroicons Style | Import Path                   | Use Cases                                                      |
| --------------- | ----------------------------- | -------------------------------------------------------------- |
| Outline (24px)  | `@heroicons/react/24/outline` | Navigation, topbar, form icons, table actions, breadcrumbs     |
| Solid (24px)    | `@heroicons/react/24/solid`   | Active nav items, status indicators, emphasis, selected states |
| Mini (20px)     | `@heroicons/react/20/solid`   | Badges, table cells, dropdown items, small buttons             |

### 10.2 Migration Strategy

1. Install `@heroicons/react`
2. Create icon mapping: every Lucide icon → Heroicons equivalent
3. Replace all imports file by file
4. Where no exact match exists, pick the closest Heroicons alternative that
   preserves meaning
5. Remove `lucide-react` from `package.json`

### 10.3 Files Affected

- `components/layout/sidebar.tsx` - nav icons
- `components/layout/topbar.tsx` - search, bell, user icons
- `components/layout/nav-items.ts` - icon references
- All feature components importing from `lucide-react` (invoice actions, status
  badges, form icons, table actions, etc.)

### 10.4 Icon Transitions (Motion)

- **Nav icon hover:** scale(1.1) + color shift (0.15s)
- **Active nav icon:** cross-fade from outline to solid variant using
  AnimatePresence (swap icon with fadeIn/fadeOut on route change)
- **Notification bell:** wiggle animation (see Section 9)
- **Action button icons:** inherit button press scale(0.97) spring
- **Status icon changes:** cross-fade between icons when status updates (e.g.
  clock → checkmark when invoice is paid)

---

## 11. Dependencies

### Install

```
framer-motion
@heroicons/react
@dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities  (for task board drag & drop)
```

### Remove

```
lucide-react
```

### Keep

```
tw-animate-css  (still useful for simple CSS-only animations where Framer Motion is overkill)
```

---

## 12. Reduced Motion Behavior

When `prefers-reduced-motion: reduce` is active:

- All movement animations (slide, scale, spring, drag) resolve to instant
  opacity transitions or static values
- CountUp shows the final number immediately
- Layout animations are disabled
- Hover effects remain (color shifts, shadows) as they don't involve movement
- The bell wiggle and pulse animations are suppressed
- Drag and drop still functions but without the lift/rotation visual feedback

---

## 13. Performance Considerations

- Use `will-change` sparingly - only on elements actively animating
- Stagger limits: all items on a page animate (default 10 per page, so all
  stagger naturally)
- Use `layout` prop only where needed (task board, list reordering) - not
  globally
- Lazy-load Framer Motion where possible via dynamic imports for pages that
  don't need it
- Chart animations trigger only when scrolled into view (intersection observer)
