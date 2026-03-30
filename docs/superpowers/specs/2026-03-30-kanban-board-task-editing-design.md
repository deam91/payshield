# Kanban Board & Task Editing — Design Spec

## Problem

The Tasks page is a basic list scoped to one project at a time. Users can't get a cross-project overview, can't edit task details, and can't see task-level time tracking. The layout doesn't match modern project management expectations (e.g., GitHub Projects board view).

## Decisions

- **Switchable Board + List** view with a tab toggle
- **Cross-project scope** with persistent filters (saved to localStorage)
- **Side sheet** for quick task editing (click card → sheet slides from right)
- **Full detail page** at `/tasks/[id]` (click title in sheet → navigates)
- **Task-level time tracking** via new `task_id` column on `time_entries`
- **Simple activity log** via `status_changed_at` column on `tasks`

---

## DB Migrations

```sql
-- Add task-level time tracking
ALTER TABLE time_entries ADD COLUMN task_id UUID REFERENCES tasks(id) ON DELETE SET NULL;

-- Add activity tracking to tasks
ALTER TABLE tasks ADD COLUMN status_changed_at TIMESTAMPTZ;
ALTER TABLE tasks ADD COLUMN description TEXT;
```

Update `Task` type:
```typescript
export interface Task {
  // ... existing fields
  description: string | null;
  status_changed_at: string | null;
}
```

Update `TimeEntry` type:
```typescript
export interface TimeEntry {
  // ... existing fields
  task_id: string | null;
}
```

---

## Tasks Page (`/tasks`) — Complete Rework

### Top Bar
- Title "Tasks"
- View toggle: **Board** | **List** (saved to localStorage key `payshield_tasks_view`)
- Filter bar: Project dropdown, Status filter, Priority filter
- Filters saved to localStorage key `payshield_tasks_filters` and restored on load
- "+ Add Task" button (opens side sheet with empty task form)

### Board View (default)
Three columns: **To Do** | **In Progress** | **Done**

Each column:
- Header: status label (colored) + task count badge
- Cards stacked vertically

Each card shows:
- Priority indicator (left border: destructive=high, amber=medium, tertiary=low)
- Task title (clickable → opens side sheet)
- Project name (muted text)
- Due date if set (muted text, bottom)

No drag-and-drop in v1. Status changes via side sheet or clicking status badge on card.

### List View
Vertical list grouped by status with collapsible sections.

Each section:
- Header: colored dot + status label + count + "+ Add" button
- Collapsible (click header to toggle)

Each row:
- Priority dot
- Task title (clickable → opens side sheet)
- Project name
- Due date
- Status badge (clickable to cycle)

### Data Fetching
Server component. Fetch all tasks with project join:
```
supabase.from("tasks").select("*, project:projects(id, name)").order("created_at", { ascending: false })
```

Apply filters client-side from localStorage state (or via URL search params for shareability).

---

## Task Side Sheet

Uses shadcn `Sheet` component (side="right").

### Fields (all editable, auto-save on change):
- **Title** — text input. Title text also serves as a link to `/tasks/[id]`
- **Status** — select dropdown (todo, in_progress, done). On change, also update `status_changed_at`
- **Priority** — select dropdown (high, medium, low)
- **Project** — select dropdown (user's projects)
- **Due Date** — date input
- **Description** — textarea

### Actions:
- **Start Timer** — starts a timer for this task's project, passing `task_id`
- **Delete** — destructive button with confirmation dialog

### Behavior:
- Opens when clicking a task card/row
- All changes saved immediately via Supabase client + `router.refresh()`
- Closes on outside click or Escape
- Sheet component: `TaskSheet` in `src/components/tasks/task-sheet.tsx`

---

## Task Detail Page (`/tasks/[id]`)

Reached by clicking the task title link in the side sheet.

### Header
- Task title (editable, h1)
- Status badge + Priority badge
- Project link (→ `/projects/[project_id]`)
- Due date display
- Edit button (toggles inline editing)
- Delete button

### Description Section
- Full-width editable textarea
- Markdown support not needed for v1

### Time Log Section
- Header: "Time Log" + total hours
- Table: date, description, duration, billable
- "Start Timer" button (creates entry with `task_id`)
- Query: `time_entries.task_id = this task's id`

### Activity Section
- Header: "Activity"
- Single entry: "Status changed to {status} — {relative time}" (from `status_changed_at`)
- Created date shown as first activity item

### Data Fetching
Server component. Parallel fetch: task (with project join), time entries (filtered by task_id), project details.

---

## Component Changes

| Component | Path | Change |
|-----------|------|--------|
| `TaskBoard` | `src/components/tasks/task-board.tsx` | **New** — Kanban 3-column board |
| `TaskBoardCard` | `src/components/tasks/task-board-card.tsx` | **New** — Card for board view |
| `TaskGroupedList` | `src/components/tasks/task-grouped-list.tsx` | **New** — List grouped by status |
| `TaskSheet` | `src/components/tasks/task-sheet.tsx` | **New** — Side sheet for editing |
| `TaskFilters` | `src/components/tasks/task-filters.tsx` | **New** — Filter bar with persistence |
| `TaskCard` | `src/components/tasks/task-card.tsx` | **Modified** — Used in project hub only (keep existing) |
| `TaskList` | `src/components/tasks/task-list.tsx` | **Modified** — Used in project hub only (keep existing) |
| `TaskProjectSelector` | `src/components/tasks/task-project-selector.tsx` | **Removed** — replaced by TaskFilters |
| `TimerWidget` | `src/components/time/timer-widget.tsx` | **Modified** — Accept optional `taskId` prop |

### New Page
- `/tasks/[id]/page.tsx` — Task detail page

---

## Timer Integration

When a timer is started from a task (via side sheet or detail page), the `task_id` is included in the `time_entries` insert:

```typescript
await supabase.from("time_entries").insert({
  user_id: user.id,
  project_id: task.project_id,
  task_id: task.id,  // NEW
  start_time: now,
  is_running: true,
  is_billable: true,
});
```

The `TimerWidget` and `TimeEntryForm` are updated to accept an optional `taskId`. The weekly view and project hub time log show the task name when available.

The localStorage timer object gains a `taskId` field:
```typescript
interface StoredTimer {
  entryId: string;
  projectId: string;
  taskId: string | null;  // NEW
  startTime: string;
}
```

---

## Filter Persistence

Filters stored in localStorage under `payshield_tasks_filters`:
```typescript
interface TaskFilters {
  projectId: string | null;  // null = all projects
  status: string | null;     // null = all statuses
  priority: string | null;   // null = all priorities
}
```

View preference stored under `payshield_tasks_view`:
```typescript
type TaskView = "board" | "list";
```

---

## Styling

Follows the established dark theme:
- Board columns: `bg-surface-low rounded-xl p-3`
- Board cards: `bg-card rounded-lg p-3 border-l-3 border-{priority-color}`
- Column headers: `text-xs font-semibold uppercase tracking-widest`
- List rows: `bg-surface-low rounded-lg px-4 py-2 hover:bg-white/5`
- Section headers: colored dot + status label
- Side sheet: shadcn Sheet, right side, max-w-md
- Detail page: follows project hub pattern (stat cards, sections)

Priority colors:
- High: `destructive` (red)
- Medium: `amber-500` (yellow)
- Low: `tertiary` (green)
