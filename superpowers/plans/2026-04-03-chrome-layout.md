# Chrome Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the dashboard content area a floating-panel appearance by using
the sidebar color as a chrome background behind a bordered, rounded content
body.

**Architecture:** Two changes. First, `--sidebar` in light mode shifts from
white to zinc-100 so the chrome is visible in both themes. Second, the dashboard
layout wrapper is restructured: an outer `bg-sidebar` chrome div wraps an inner
`bg-background` content body with
`ml-2 mt-2 rounded-tl-xl border-t border-l border-border`.

**Tech Stack:** Next.js App Router, Tailwind CSS v4 (CSS custom properties in
`globals.css`, no config file), shadcn/ui

---

### Task 1: Update sidebar color token for light mode

**Files:**

- Modify: `src/app/globals.css:83`

- [ ] **Step 1: Change `--sidebar` in `:root`**

In `src/app/globals.css`, find line 83:

```css
--sidebar: #ffffff;
```

Change to:

```css
--sidebar: #f4f4f5;
```

- [ ] **Step 2: Verify visually**

Run `npm run dev`, open the app in light mode. The sidebar should now appear as
a very light gray (`#f4f4f5`) instead of white. The content area will still be
white - the subtle difference is intentional.

- [ ] **Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "feat: set sidebar light mode to zinc-100 for chrome layout"
```

---

### Task 2: Restructure dashboard layout for chrome effect

**Files:**

- Modify: `src/app/(dashboard)/layout.tsx:36-43`

- [ ] **Step 1: Replace the layout wrapper structure**

In `src/app/(dashboard)/layout.tsx`, replace the return JSX from:

```tsx
return (
  <div className="min-h-screen bg-background">
    <Sidebar profile={typedProfile} />
    <div className="md:pl-64 bg-sidebar min-h-screen">
      <div className="mt-2 ml-2 rounded-tl-xl border-t border-l border-white bg-background min-h-[calc(100vh-0.5rem)]">
        <Topbar />
        <main className="px-6 pb-6 pt-6">
          <DashboardShell>{children}</DashboardShell>
        </main>
      </div>
    </div>
  </div>
);
```

To:

```tsx
return (
  <div className="min-h-screen">
    <Sidebar profile={typedProfile} />
    <div className="md:pl-64 bg-sidebar min-h-screen">
      <div className="ml-2 mt-2 rounded-tl-xl border-t border-l border-border bg-background min-h-screen">
        <Topbar />
        <main className="p-6">
          <DashboardShell>{children}</DashboardShell>
        </main>
      </div>
    </div>
  </div>
);
```

Key changes:

- Outer div: remove `bg-background` (chrome wrapper provides the bg)
- Chrome div: `bg-sidebar min-h-screen` (fills column with sidebar color)
- Body div:
  `ml-2 mt-2 rounded-tl-xl border-t border-l border-border bg-background min-h-screen`
  (fixed border color, correct margins)
- `<main>`: back to `p-6` (uniform padding)

- [ ] **Step 2: Verify visually - dark mode**

In dark mode the chrome (`#18181b`) should be visible in the 8px gap on the top
and left edges of the content body (`#09090b`). The top-left corner should be
rounded. The border on those two edges should be visible.

- [ ] **Step 3: Verify visually - light mode**

In light mode the chrome (`#f4f4f5`) should be visible as a subtle light gray
strip on the top and left. The content body (`#ffffff`) sits slightly inset. The
border (`#e4e4e7`) traces the top and left edges.

- [ ] **Step 4: Commit**

```bash
git add src/app/(dashboard)/layout.tsx
git commit -m "feat: apply chrome layout with floating content body"
```
