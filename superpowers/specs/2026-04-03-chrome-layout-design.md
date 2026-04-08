# Chrome Layout Design

## Goal

Give the main content area a "floating panel" appearance: the content body sits
on top of a chrome background that shares the same color as the sidebar,
creating visual depth and a clear app shell hierarchy.

## Problem

The current layout is flat - sidebar and content area are both `bg-background`,
no visual separation between them. Attempts to add a border failed because
`border-white` is invisible on a white background, and `border-border` alone
felt disconnected without a backing color.

## Design

### Structure

```
<div> min-h-screen (no bg)
  <Sidebar />            ← fixed, bg-sidebar
  <div> md:pl-64 bg-sidebar min-h-screen   ← chrome wrapper, same color as sidebar
    <div> ml-2 mt-2 rounded-tl-xl border-t border-l border-border bg-background   ← floating body
      <Topbar />
      <main> p-6
```

The chrome wrapper fills the content column with the sidebar color. The inner
body floats on it with an 8px gap on top and left, a `rounded-tl-xl` corner, and
`border-t border-l border-border`. This creates the appearance of the content
panel lifting off the sidebar background.

### Color changes

**`src/app/globals.css`**

In `:root` (light mode):

- `--sidebar`: `#ffffff` → `#f4f4f5` (zinc-100)

This makes the light mode chrome visible - without it, sidebar and body are both
white and the gap effect reads as nothing. Dark mode sidebar (`#18181b`) already
contrasts enough against body (`#09090b`), no change needed.

### Files to change

| File                             | Change                                              |
| -------------------------------- | --------------------------------------------------- |
| `src/app/globals.css`            | `--sidebar` light: `#ffffff` → `#f4f4f5`            |
| `src/app/(dashboard)/layout.tsx` | Add chrome wrapper div, add inner floating body div |

### Expected result

- **Dark mode:** Sidebar `#18181b`, chrome `#18181b`, content body `#09090b` -
  clear depth
- **Light mode:** Sidebar `#f4f4f5`, chrome `#f4f4f5`, content body `#ffffff` -
  subtle lift
- Corner radius `rounded-tl-xl` on top-left of content body
- `border-t border-l border-border` - top and left edge only
- `mt-2 ml-2` gap between chrome edge and body (8px on each side)

### Out of scope

- No changes to the sidebar component itself
- No changes to border-radius or gap size on the right/bottom edges (body bleeds
  to screen edge intentionally)
- No responsive changes below `md` breakpoint (sidebar is hidden on mobile
  anyway)
