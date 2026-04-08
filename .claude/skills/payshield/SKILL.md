---
name: payshield
description: Use when designing, reviewing, or modifying any UI in this project - before committing UI changes, when picking color tokens, writing component markup, debugging dark mode, or brainstorming a new feature. Covers colors, typography, spacing, component patterns, and layout rules for the PayShield app.
---

## Brainstorming

If the user is **proposing or exploring a new feature**, invoke
`superpowers:brainstorming` immediately after reading this skill.

---

## Stack

- **Framework:** Next.js App Router - read `node_modules/next/dist/docs/` before
  touching routing/caching
- **CSS:** Tailwind v4 - no `tailwind.config.ts`, all config via `@theme` in
  `globals.css`
- **Components:** shadcn/ui base-nova via `@import "shadcn/tailwind.css"`
- **Icons:** Heroicons 24 outline (default), 16 solid (badges/small UI)
- **Fonts:** Inter via `--font-inter`, Geist Mono via `--font-geist-mono`
- **Dark mode:** Class-based (`.dark` on `<html>`), default is **dark**

---

## Color Tokens

Never hardcode hex - always use semantic tokens.

| Token                | Light                       | Dark      | Use                        |
| -------------------- | --------------------------- | --------- | -------------------------- |
| `--primary`          | `#6d71e8`                   | `#b8c3ff` | Buttons, links, active nav |
| `--background`       | `#ffffff`                   | `#09090b` | Page background            |
| `--foreground`       | `#09090b`                   | `#fafafa` | Default text               |
| `--muted-foreground` | `#71717a`                   | `#a1a1aa` | Labels, secondary text     |
| `--surface-low`      | `#f9f9f9`                   | `#111113` | Card/section backgrounds   |
| `--surface-high`     | `#f4f4f5`                   | `#18181b` | Hover states               |
| `--surface-highest`  | `#e4e4e7`                   | `#27272a` | Timeline lines             |
| `--border`           | `#e4e4e7`                   | `#27272a` | Borders, dividers          |
| `--sidebar`          | `#f4f4f5`                   | `#0c0c0c` | Sidebar background         |
| `--tertiary`         | `oklch(0.65 0.2 155)`       | same      | Success/paid               |
| `--destructive`      | `oklch(0.577 0.245 27.325)` | same      | Error/danger               |

**Raw values (document surfaces only - theme-independent):**

- PDF canvas: `#e8e8e8` light / `bg-neutral-600` dark
- Editor canvas: `#f0f0f0` light / `bg-neutral-700` dark
- Document paper: always `bg-white` + `colorScheme: "light"` +
  `text-neutral-900`

---

## Typography

| Role           | Classes                                                             |
| -------------- | ------------------------------------------------------------------- |
| Page heading   | `text-3xl font-mono font-medium tracking-tight`                     |
| Section title  | `text-xs font-bold uppercase tracking-widest text-muted-foreground` |
| Body           | `text-sm`                                                           |
| Secondary body | `text-sm text-muted-foreground`                                     |
| Small label    | `text-xs text-muted-foreground`                                     |
| Badge/chip     | `text-[10px] font-semibold`                                         |
| Mono value     | `font-mono`                                                         |

---

## Border Radius (`--radius: 0.625rem`)

| Class          | Size | Use                        |
| -------------- | ---- | -------------------------- |
| `rounded-sm`   | ~3px | Document paper             |
| `rounded-md`   | 8px  | Inputs, small elements     |
| `rounded-lg`   | 10px | Buttons, toolbar buttons   |
| `rounded-xl`   | 14px | Cards, section containers  |
| `rounded-2xl`  | 18px | Page shell top-left corner |
| `rounded-full` | 50%  | Badges, avatars            |

---

## Dashboard Shell

```
min-h-screen
└── Sidebar (fixed left, w-64, bg-sidebar)
└── md:pl-64 bg-sidebar flex-col
    └── ml-4 mt-4 rounded-tl-2xl overflow-hidden
        border-t border-l border-white/10 dark:border-white/15
        bg-background flex-1
        └── <main class="p-6">
            └── DashboardShell → {children}
```

No topbar - gap handled by `mt-4`. Always keep `overflow-hidden` on the content
shell.

---

## Document Viewer Layout

```
-mx-6 -mt-6 -mb-6   ← escapes main's p-6
flex-col lg:flex-row lg:overflow-hidden lg:h-[calc(100vh-2.5rem)]
```

**Left panel (details/form):**
`overflow-y-auto min-h-0 lg:rounded-tl-2xl lg:w-1/2 shrink-0` **Right panel
(PDF/editor):** `lg:flex-1 lg:border-l lg:h-full`

`lg:rounded-tl-2xl` lives on the **left panel** - always present, matches shell
corner.

---

## PDF Panel

```tsx
<div className="flex flex-col h-full bg-background rounded-tl-lg overflow-hidden">
  <div className="flex items-center gap-2 border-b border-border px-3 py-2 shrink-0"> {/* toolbar */}
  <div className="flex-1 overflow-auto bg-[#e8e8e8] dark:bg-neutral-600 p-6"> {/* canvas */}
    <div className="w-full aspect-[210/297] shadow-[0_2px_16px_rgba(0,0,0,0.18)]"> {/* A4 */}
      <iframe style={{ colorScheme: "light" }} src={`${url}#toolbar=0&navpanes=0`} />
```

Paper wrapper must use `aspect-[210/297]` - never `h-full`.

---

## Document Editor

```tsx
<div className="flex flex-col h-full bg-background rounded-tl-lg overflow-hidden">
  <div className="flex items-center gap-1 border-b border-border px-3 py-2 shrink-0"> {/* toolbar */}
  <div className="flex-1 overflow-y-auto bg-[#f0f0f0] dark:bg-neutral-700 p-8"> {/* canvas */}
    <div className="mx-auto max-w-[680px] min-h-full bg-white rounded-sm
                    shadow-[0_2px_12px_rgba(0,0,0,0.12)] text-neutral-900"
         style={{ colorScheme: "light" }}>
      <EditorContent className="[&_.tiptap]:px-12 [&_.tiptap]:pt-10 [&_.tiptap]:pb-16
                                 [&_.tiptap]:prose [&_.tiptap]:prose-sm [&_.tiptap]:max-w-none
                                 [&_.tiptap]:outline-none" />
```

---

## Card Sections (right panel)

```tsx
<section className="bg-surface-low rounded-xl border p-6 space-y-6">
  <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">TITLE</h3>
```

Space between sections: `space-y-8`.

---

## Buttons & Nav

**Button variants:** `default` (primary CTA) · `outline` (secondary/Edit) ·
`ghost` (cancel) · `destructive` · `link` **Sizes:** `xs` · `sm` · default ·
`lg` - use `sm` for most detail page actions **Inline icons:**
`data-icon="inline-start"` or `data-icon="inline-end"` on the SVG

**Nav link:** `rounded-lg px-4 py-2.5 text-sm font-medium` **Active:**
`text-primary` + Framer Motion `layoutId="nav-indicator"` bg **Inactive:**
`text-muted-foreground hover:text-foreground hover:bg-accent` **Badge:**
`bg-primary/10 text-primary rounded-full px-1.5 py-0.5 text-[10px] font-semibold`

---

## Pre-Commit Checklist

- [ ] Colors - semantic tokens only, no raw hex/tailwind grays
- [ ] Dark mode - tested both; document paper always white +
      `colorScheme:light`; canvas uses dark variants
- [ ] Corners - `rounded-xl` cards, `rounded-lg` buttons, `rounded-tl-2xl` left
      panel of document viewer
- [ ] Overflow - every `rounded-*` container clipping children has
      `overflow-hidden`
- [ ] Typography - section titles
      `text-xs font-bold uppercase tracking-widest text-muted-foreground`; body
      `text-sm`
- [ ] Spacing - right panels `p-6 space-y-8` between sections; cards `p-6`
- [ ] PDF iframe - `colorScheme:"light"`, `#toolbar=0&navpanes=0`,
      `aspect-[210/297]` on wrapper
- [ ] Document text - paper has `text-neutral-900` + `colorScheme:"light"`
      regardless of app theme
- [ ] Borders - sections use `border` token; layout shell uses
      `border-white/10 dark:border-white/15`

---

## Common Mistakes

1. `h-full` on PDF paper → use `aspect-[210/297]`
2. `\u2026` in JSX text → use literal `…`
3. `?v=timestamp` on storage paths → use a `key` prop increment to force remount
4. `rounded-*` without `overflow-hidden` → children bleed past corners
5. `bg-white`/`bg-gray-*` in app UI → use `bg-background`, `bg-surface-low`,
   etc.
6. Hardcoded hex in app UI → only allowed for PDF/editor canvas and document
   paper

---

## Critical File Paths

| What                  | Path                                                  |
| --------------------- | ----------------------------------------------------- |
| Global CSS + tokens   | `src/app/globals.css`                                 |
| Dashboard layout      | `src/app/(dashboard)/layout.tsx`                      |
| Document viewer split | `src/components/ui/document-viewer-layout.tsx`        |
| PDF viewer panel      | `src/components/ui/pdf-panel.tsx`                     |
| Tiptap editor         | `src/components/ui/document-editor.tsx`               |
| Invoice detail        | `src/components/invoices/invoice-detail-client.tsx`   |
| Contract detail       | `src/components/contracts/contract-detail-client.tsx` |
| Sidebar               | `src/components/layout/sidebar.tsx`                   |
| Button                | `src/components/ui/button.tsx`                        |
