# Color System Redesign - Zinc Dark

**Date:** 2026-04-02 **Status:** Approved

## Context

The current color system uses a blue-gray tinted dark mode
(`oklch(0.16 0.01 250)`) and a plain white light mode. The goal is to replace
both with a more deliberate, brand-consistent palette:

- **Dark mode**: zinc-based near-black with a neutral dark gray scale
- **Light mode**: pure white with zinc-dark text (high contrast, no warm/cool
  tint)
- **Accent**: lavender-blue (kept from current design, adjusted to work on zinc)
- **Cards**: transparent with border only in both modes - no filled background

Only `src/app/globals.css` needs to change. All components use CSS variables, so
no component code is touched.

---

## Token Specification

### Light Mode (`:root`)

| Token                          | Value                       | Notes                                          |
| ------------------------------ | --------------------------- | ---------------------------------------------- |
| `--background`                 | `#ffffff`                   | Pure white                                     |
| `--foreground`                 | `#09090b`                   | Zinc-950 - near-black text                     |
| `--card`                       | `transparent`               | Border-only cards                              |
| `--card-foreground`            | `#09090b`                   |                                                |
| `--popover`                    | `#ffffff`                   |                                                |
| `--popover-foreground`         | `#09090b`                   |                                                |
| `--primary`                    | `#6d71e8`                   | Lavender-blue, slightly saturated for light bg |
| `--primary-foreground`         | `#ffffff`                   |                                                |
| `--secondary`                  | `#f4f4f5`                   | Zinc-100                                       |
| `--secondary-foreground`       | `#09090b`                   |                                                |
| `--muted`                      | `#f4f4f5`                   | Zinc-100                                       |
| `--muted-foreground`           | `#71717a`                   | Zinc-500                                       |
| `--accent`                     | `#f4f4f5`                   | Zinc-100                                       |
| `--accent-foreground`          | `#09090b`                   |                                                |
| `--destructive`                | `oklch(0.577 0.245 27.325)` | Keep existing red                              |
| `--destructive-foreground`     | `#ffffff`                   |                                                |
| `--border`                     | `#e4e4e7`                   | Zinc-200                                       |
| `--input`                      | `#e4e4e7`                   | Zinc-200                                       |
| `--ring`                       | `#6d71e8`                   | Match primary                                  |
| `--sidebar`                    | `#ffffff`                   | Same as background                             |
| `--sidebar-foreground`         | `#09090b`                   |                                                |
| `--sidebar-primary`            | `#6d71e8`                   |                                                |
| `--sidebar-primary-foreground` | `#ffffff`                   |                                                |
| `--sidebar-accent`             | `#f4f4f5`                   |                                                |
| `--sidebar-accent-foreground`  | `#09090b`                   |                                                |
| `--sidebar-border`             | `#e4e4e7`                   |                                                |
| `--sidebar-ring`               | `#6d71e8`                   |                                                |

### Dark Mode (`.dark`)

| Token                          | Value                      | Notes                                |
| ------------------------------ | -------------------------- | ------------------------------------ |
| `--background`                 | `#09090b`                  | Zinc-950                             |
| `--foreground`                 | `#fafafa`                  | Zinc-50                              |
| `--card`                       | `transparent`              | Border-only cards                    |
| `--card-foreground`            | `#fafafa`                  |                                      |
| `--popover`                    | `#18181b`                  | Zinc-900                             |
| `--popover-foreground`         | `#fafafa`                  |                                      |
| `--primary`                    | `#b8c3ff`                  | Lavender-blue, lightened for dark bg |
| `--primary-foreground`         | `#1a1a2e`                  |                                      |
| `--secondary`                  | `#27272a`                  | Zinc-800                             |
| `--secondary-foreground`       | `#fafafa`                  |                                      |
| `--muted`                      | `#18181b`                  | Zinc-900                             |
| `--muted-foreground`           | `#a1a1aa`                  | Zinc-400                             |
| `--accent`                     | `#27272a`                  | Zinc-800                             |
| `--accent-foreground`          | `#fafafa`                  |                                      |
| `--destructive`                | `oklch(0.8 0.12 20)`       | Keep existing                        |
| `--destructive-foreground`     | `oklch(0.25 0.08 20)`      |                                      |
| `--border`                     | `#27272a`                  | Zinc-800                             |
| `--input`                      | `#27272a`                  | Zinc-800                             |
| `--ring`                       | `rgba(184, 195, 255, 0.4)` | Primary at 40% opacity               |
| `--sidebar`                    | `#18181b`                  | Zinc-900 - one step up from bg       |
| `--sidebar-foreground`         | `#fafafa`                  |                                      |
| `--sidebar-primary`            | `#b8c3ff`                  |                                      |
| `--sidebar-primary-foreground` | `#09090b`                  |                                      |
| `--sidebar-accent`             | `#27272a`                  |                                      |
| `--sidebar-accent-foreground`  | `#fafafa`                  |                                      |
| `--sidebar-border`             | `#27272a`                  |                                      |
| `--sidebar-ring`               | `rgba(184, 195, 255, 0.4)` |                                      |

---

## Custom Tokens

The current system defines extended tokens (`--tertiary`,
`--surface-low/high/highest`, `--outline`, `--outline-variant`,
`--primary-container`). These should be updated to match the zinc scale:

### Light mode custom tokens

| Token                   | Value                 |
| ----------------------- | --------------------- |
| `--tertiary`            | `oklch(0.65 0.2 155)` |
| `--tertiary-foreground` | `oklch(0.2 0.05 155)` |
| `--surface-low`         | `#f9f9f9`             |
| `--surface-high`        | `#f4f4f5`             |
| `--surface-highest`     | `#e4e4e7`             |
| `--outline`             | `#a1a1aa`             |
| `--outline-variant`     | `#d4d4d8`             |
| `--primary-container`   | `#6d71e8`             |

### Dark mode custom tokens

| Token                   | Value                  |
| ----------------------- | ---------------------- |
| `--tertiary`            | `oklch(0.78 0.18 155)` |
| `--tertiary-foreground` | `oklch(0.2 0.05 155)`  |
| `--surface-low`         | `#111113`              |
| `--surface-high`        | `#18181b`              |
| `--surface-highest`     | `#27272a`              |
| `--outline`             | `#52525b`              |
| `--outline-variant`     | `#3f3f46`              |
| `--primary-container`   | `#3d3f8f`              |

---

## Scope - Color System

- **File:** `src/app/globals.css` only
- **Sections changed:** `:root` and `.dark` CSS variable blocks
- **Not changed:** `@theme inline` mappings, Tailwind config

---

## Theme Toggle

### Design decisions

- **Placement:** Topbar, right side - between `NotificationDropdown` and
  `UserMenu`
- **Animation:** Circular reveal using the View Transition API - a circle
  expands from the button origin, revealing the new theme beneath
- **Package:** `next-themes` (already installed at `^0.4.6`)

### Files to create / modify

| File                                          | Action                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `src/components/providers/theme-provider.tsx` | Create - thin wrapper around `next-themes` `ThemeProvider`                                           |
| `src/app/layout.tsx`                          | Modify - wrap app in `ThemeProvider` with `attribute="class"`, `defaultTheme="dark"`, `enableSystem` |
| `src/components/layout/theme-toggle.tsx`      | Create - client component with sun/moon icon and View Transition animation                           |
| `src/components/layout/topbar.tsx`            | Modify - add `<ThemeToggle />` to right icon cluster                                                 |

### ThemeProvider setup

```tsx
// src/components/providers/theme-provider.tsx
"use client";
import { ThemeProvider as NextThemesProvider } from "next-themes";
export function ThemeProvider({ children, ...props }) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

Wrap in `src/app/layout.tsx`:

```tsx
<ThemeProvider
  attribute="class"
  defaultTheme="dark"
  enableSystem
  disableTransitionOnChange={false}
>
  {children}
</ThemeProvider>;
```

### ThemeToggle animation

Uses `document.startViewTransition()` to trigger the circular clip-path reveal:

```tsx
// Pseudocode - actual implementation uses useTheme() from next-themes
function toggleTheme(e: React.MouseEvent) {
  const x = e.clientX, y = e.clientY;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  if (!document.startViewTransition) {
    setTheme(isDark ? "light" : "dark");
    return;
  }
  document.startViewTransition(() => {
    setTheme(isDark ? "light" : "dark");
  }).ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 500,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
        pseudoElement: "::view-transition-new(root)",
      },
    );
  });
}
```

CSS needed in `globals.css`:

```css
::view-transition-old(root),
::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}
```

Firefox fallback: `document.startViewTransition` is undefined - falls back to
instant toggle silently.

---

## Verification

1. Toggle light/dark - circular reveal expands from button click position
2. Firefox: instant toggle (no animation), no errors
3. Both themes render correctly with zinc palette
4. Cards appear transparent with visible border only
5. Sidebar: `#18181b` dark / `#ffffff` light
6. Primary accent (buttons, active nav) shows lavender-blue in both modes
7. Text contrast passes WCAG AA: `#09090b` on `#ffffff` and `#fafafa` on
   `#09090b`
