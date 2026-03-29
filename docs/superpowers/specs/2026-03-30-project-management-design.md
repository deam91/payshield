# Project Management Feature — Design Spec

## Problem

PayShield's Time and Tasks pages require a project to be selected, but there is no UI to create or manage projects. The `projects` table exists in Supabase with RLS policies, the `Project` TypeScript type is defined, and tier limits are coded (`canCreateProject()`), but the user-facing layer is entirely missing.

## Decision

Follow the Clients pattern: dedicated routes for list/create/detail, with a detail page that serves as a full project hub. Quick-create dialogs on Time/Tasks pages for contextual creation.

---

## Routes & Navigation

| Route | Purpose | Component type |
|-------|---------|---------------|
| `/projects` | List all projects with status filter | Server component |
| `/projects/new` | Create project form | Client component |
| `/projects/[id]` | Project hub (detail + inline tasks, time, expenses) | Server component |
| `/projects/[id]/edit` | Edit project (reuses form component) | Client component |

**Sidebar:** Add "Projects" nav item between "Contracts" and "Time" using `FolderKanban` icon from Lucide.

---

## DB Migration

Add two columns to the `projects` table:

```sql
ALTER TABLE projects ADD COLUMN rate_type TEXT DEFAULT 'hourly' CHECK (rate_type IN ('hourly', 'fixed'));
ALTER TABLE projects ADD COLUMN budget DECIMAL;
```

Update the `Project` TypeScript type:

```typescript
export interface Project {
  id: string;
  user_id: string;
  client_id: string | null;
  name: string;
  description: string | null;
  hourly_rate: number | null;
  rate_type: "hourly" | "fixed";
  budget: number | null;
  status: "active" | "completed" | "archived";
  created_at: string;
  client?: Client;
}
```

---

## Projects List Page (`/projects`)

**Layout:** Card grid (responsive: 1 col mobile, 2 col tablet, 3 col desktop).

**Each card shows:**
- Project name (bold)
- Client name (muted, if linked)
- Status badge: active = `bg-tertiary/20 text-tertiary`, completed = `bg-muted text-muted-foreground`, archived = `bg-muted text-muted-foreground/60`
- Rate display: "$85/hr" for hourly, "$5,000 budget" for fixed
- Task progress: "3/8 tasks done" with a thin progress bar
- Total hours logged

**Top bar:** Title "Projects" + "New Project" button (`bg-primary-container`).

**Filter:** Status tabs — All | Active | Completed | Archived. Default to Active.

**Tier enforcement:** If free tier user at 3 projects, "New Project" button is disabled. Shows "Upgrade to Pro for unlimited projects" message.

**Empty state:** "No projects yet. Create your first project to start tracking time and tasks." with a CTA button.

**Data fetching:** Server component. Fetch projects with client join. Aggregate task counts (`select count(*) ... group by project_id`) and time totals in parallel via `Promise.all`.

---

## Project Form Component

**Shared component** used by `/projects/new` and `/projects/[id]/edit`.

**Fields:**
- Name (required, text input)
- Client (optional, select dropdown from user's clients)
- Rate Type (select: "Hourly" | "Fixed Price")
- Hourly Rate (number input, shown when rate_type = "hourly", label: "Hourly Rate ($)")
- Budget (number input, shown when rate_type = "fixed", label: "Total Budget ($)")
- Description (optional, textarea)

**Behavior:**
- On create: insert into `projects` table, redirect to `/projects/[id]`
- On edit: update the project, redirect back to `/projects/[id]`
- Enforce tier limit on create via `canCreateProject()`

---

## Project Hub (`/projects/[id]`)

The central workspace for a single project.

### Header
- Project name (h1) + status badge + edit button (pencil icon, links to edit page)
- Client name (linked to `/clients/[client_id]`) + rate display
- Status action button: "Mark Complete" (active -> completed), "Reactivate" (completed -> active), "Archive" (any -> archived)

### Summary Stats Row
4 stat cards matching the dashboard stat-card pattern (border-left accent, 3xl bold value, uppercase label):

| Stat | Accent | Value |
|------|--------|-------|
| Total Hours | `border-primary` | Sum of all time entry durations |
| Hours This Week | `border-outline` | Sum of this week's entries |
| Tasks Done | `border-tertiary` | "X/Y" completed vs total |
| Revenue | `border-primary-container` | hours x rate (hourly) or budget progress (fixed) |

### Tasks Section
- Section header: "Tasks" + task count
- Reuses existing `TaskList` component directly, passing `tasks` and `projectId`
- Full inline CRUD: add tasks, cycle status, start timer
- No changes needed to `TaskList` or `TaskCard` — they already accept the required props

### Time Entries Section
- Section header: "Time Log" + "View All" link (to `/time` pre-filtered)
- Table showing recent entries (last 10): date, description, duration, billable badge
- If empty: "No time logged yet. Start a timer from the tasks above."

### Expenses Section
- Section header: "Expenses" + "View All" link (to `/expenses`)
- Table showing linked expenses: date, description, category badge, amount
- If empty: "No expenses linked to this project."

**Data fetching:** Server component. `Promise.all` for project, tasks, time entries (with limit), and expenses (with limit).

---

## Quick-Create Dialog (`ProjectQuickCreate`)

A reusable client component (`"use client"`) using the shadcn Dialog.

**Fields:** Name (required) + Client (optional select) + Rate Type + Rate/Budget.

**Trigger points:**
- Time page: "+" button next to timer project select, or prominent CTA if `projects.length === 0`
- Tasks page: "+" button next to `TaskProjectSelector`, or prominent CTA if `projects.length === 0`

**Behavior:**
- On success: `router.refresh()` to reload project lists
- On tier limit: show disabled state with upgrade message
- Accepts `clients` and `profile` (for tier check) as props

---

## Components Summary

| Component | Path | Type | New/Modified |
|-----------|------|------|-------------|
| `ProjectCard` | `src/components/projects/project-card.tsx` | Server | New |
| `ProjectForm` | `src/components/projects/project-form.tsx` | Client | New |
| `ProjectQuickCreate` | `src/components/projects/project-quick-create.tsx` | Client | New |
| `ProjectStatusActions` | `src/components/projects/project-status-actions.tsx` | Client | New |
| `ProjectStats` | `src/components/projects/project-stats.tsx` | Server | New |
| `ProjectTimeLog` | `src/components/projects/project-time-log.tsx` | Server | New |
| `ProjectExpenses` | `src/components/projects/project-expenses.tsx` | Server | New |
| `nav-items.ts` | `src/components/layout/nav-items.ts` | — | Modified |
| `TaskList` | `src/components/tasks/task-list.tsx` | Client | Unchanged |
| `TimerWidget` | `src/components/time/timer-widget.tsx` | Client | Modified (add quick-create) |
| `TaskProjectSelector` | `src/components/tasks/task-project-selector.tsx` | Client | Modified (add quick-create) |

---

## Styling

Follow the dark theme established in the recent redesign:
- Cards: `bg-card rounded-xl` with appropriate padding
- Stat cards: `border-l-4` accent pattern
- Tables: `bg-surface-low rounded-xl`, `divide-y divide-white/5`
- Buttons: `bg-primary-container text-primary-foreground` for primary actions
- Links: `text-primary hover:underline`
- Badges: `bg-{color}/20 text-{color}` pattern
- Labels: `text-xs font-semibold text-muted-foreground uppercase tracking-widest`

---

## Tier Limits

- Free: 3 projects max (enforced via `canCreateProject()` from `tier-limits.ts`)
- Pro: unlimited
- Enforcement points: "New Project" button on list page, ProjectForm submit, ProjectQuickCreate submit
- UI: disabled button + "Upgrade to Pro" message when at limit
