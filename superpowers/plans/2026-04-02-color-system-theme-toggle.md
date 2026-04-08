# Color System & Theme Toggle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current blue-gray color system with a zinc-dark palette
(both light and dark modes) and add an animated theme toggle to the topbar with
a circular View Transition API reveal.

**Architecture:** Update all CSS variable values in `globals.css` (no component
changes needed for color). Add a `ThemeProvider` wrapper around the app root.
Add a `ThemeToggle` client component to the topbar that triggers a clip-path
circle animation via `document.startViewTransition`.

**Tech Stack:** Next.js App Router, `next-themes@^0.4.6`, View Transition API
(with instant fallback for Firefox), Tailwind CSS v4, `@heroicons/react`

---

## File Map

| File                                          | Action | Responsibility                                                                   |
| --------------------------------------------- | ------ | -------------------------------------------------------------------------------- |
| `src/app/globals.css`                         | Modify | Replace all `:root` and `.dark` CSS variable values; add `::view-transition` CSS |
| `src/components/providers/theme-provider.tsx` | Create | Thin `next-themes` wrapper - makes `ThemeProvider` a Client Component            |
| `src/app/layout.tsx`                          | Modify | Wrap app in `ThemeProvider`; remove hardcoded `className="dark"` from `<html>`   |
| `src/components/layout/theme-toggle.tsx`      | Create | Client component - sun/moon button with View Transition circular reveal          |
| `src/components/layout/topbar.tsx`            | Modify | Import and render `<ThemeToggle />` in the right icon cluster                    |

---

### Task 1: Update CSS variables - light mode

**Files:**

- Modify: `src/app/globals.css` (`:root` block only)

- [ ] **Replace the entire `:root` block** with the zinc palette:

```css
:root {
  --background: #ffffff;
  --foreground: #09090b;
  --card: transparent;
  --card-foreground: #09090b;
  --popover: #ffffff;
  --popover-foreground: #09090b;
  --primary: #6d71e8;
  --primary-foreground: #ffffff;
  --secondary: #f4f4f5;
  --secondary-foreground: #09090b;
  --muted: #f4f4f5;
  --muted-foreground: #71717a;
  --accent: #f4f4f5;
  --accent-foreground: #09090b;
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: #ffffff;
  --border: #e4e4e7;
  --input: #e4e4e7;
  --ring: #6d71e8;
  --radius: 0.625rem;
  --sidebar: #ffffff;
  --sidebar-foreground: #09090b;
  --sidebar-primary: #6d71e8;
  --sidebar-primary-foreground: #ffffff;
  --sidebar-accent: #f4f4f5;
  --sidebar-accent-foreground: #09090b;
  --sidebar-border: #e4e4e7;
  --sidebar-ring: #6d71e8;
  --tertiary: oklch(0.65 0.2 155);
  --tertiary-foreground: oklch(0.2 0.05 155);
  --surface-low: #f9f9f9;
  --surface-high: #f4f4f5;
  --surface-highest: #e4e4e7;
  --outline: #a1a1aa;
  --outline-variant: #d4d4d8;
  --primary-container: #6d71e8;
}
```

- [ ] **Verify** the file saved and no syntax errors by checking the dev server
      doesn't crash.

- [ ] **Commit**

```bash
git add src/app/globals.css
git commit -m "style: update light mode CSS variables to zinc palette"
```

---

### Task 2: Update CSS variables - dark mode

**Files:**

- Modify: `src/app/globals.css` (`.dark` block only)

- [ ] **Replace the entire `.dark` block** with:

```css
.dark {
  --background: #09090b;
  --foreground: #fafafa;
  --card: transparent;
  --card-foreground: #fafafa;
  --popover: #18181b;
  --popover-foreground: #fafafa;
  --primary: #b8c3ff;
  --primary-foreground: #1a1a2e;
  --secondary: #27272a;
  --secondary-foreground: #fafafa;
  --muted: #18181b;
  --muted-foreground: #a1a1aa;
  --accent: #27272a;
  --accent-foreground: #fafafa;
  --destructive: oklch(0.8 0.12 20);
  --destructive-foreground: oklch(0.25 0.08 20);
  --border: #27272a;
  --input: #27272a;
  --ring: rgba(184, 195, 255, 0.4);
  --sidebar: #18181b;
  --sidebar-foreground: #fafafa;
  --sidebar-primary: #b8c3ff;
  --sidebar-primary-foreground: #09090b;
  --sidebar-accent: #27272a;
  --sidebar-accent-foreground: #fafafa;
  --sidebar-border: #27272a;
  --sidebar-ring: rgba(184, 195, 255, 0.4);
  --tertiary: oklch(0.78 0.18 155);
  --tertiary-foreground: oklch(0.2 0.05 155);
  --surface-low: #111113;
  --surface-high: #18181b;
  --surface-highest: #27272a;
  --outline: #52525b;
  --outline-variant: #3f3f46;
  --primary-container: #3d3f8f;
}
```

- [ ] **Commit**

```bash
git add src/app/globals.css
git commit -m "style: update dark mode CSS variables to zinc palette"
```

---

### Task 3: Add View Transition CSS

**Files:**

- Modify: `src/app/globals.css` (`@layer base` block)

- [ ] **Add** these rules inside the existing `@layer base` block (after the
      existing rules):

```css
@layer base {
  /* existing rules stay ... */

  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none;
    mix-blend-mode: normal;
  }
}
```

- [ ] **Commit**

```bash
git add src/app/globals.css
git commit -m "style: add view-transition reset rules for theme animation"
```

---

### Task 4: Create ThemeProvider

**Files:**

- Create: `src/components/providers/theme-provider.tsx`

- [ ] **Create the file:**

```tsx
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

- [ ] **Commit**

```bash
git add src/components/providers/theme-provider.tsx
git commit -m "feat: add ThemeProvider wrapper for next-themes"
```

---

### Task 5: Wire ThemeProvider into root layout

**Files:**

- Modify: `src/app/layout.tsx`

- [ ] **Replace** the current layout with:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { QueryProvider } from "@/lib/query";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "PayShield - Freelancer Business Platform",
  description:
    "Invoicing, contracts, time tracking, and payment reminders for freelancers.",
};

export default function RootLayout(
  { children }: { children: React.ReactNode },
) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

Key changes:

- Removed `className="dark"` from `<html>` - `next-themes` manages this now
- `suppressHydrationWarning` stays (required by `next-themes`)
- `defaultTheme="dark"` so new users start in dark mode
- `disableTransitionOnChange={false}` allows our custom View Transition
  animation to run

- [ ] **Verify** app loads in dark mode and no hydration warnings in console.

- [ ] **Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat: wire ThemeProvider into root layout"
```

---

### Task 6: Create ThemeToggle component

**Files:**

- Create: `src/components/layout/theme-toggle.tsx`

- [ ] **Create the file:**

```tsx
"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@heroicons/react/16/solid";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const isDark = theme === "dark";
    const next = isDark ? "light" : "dark";

    if (!document.startViewTransition) {
      setTheme(next);
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = document.startViewTransition(() => {
      setTheme(next);
    });

    transition.ready.then(() => {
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

  if (!mounted) {
    return <div className="size-8" />;
  }

  return (
    <button
      onClick={toggle}
      className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
      aria-label="Toggle theme"
    >
      {theme === "dark"
        ? <SunIcon className="size-4" />
        : <MoonIcon className="size-4" />}
    </button>
  );
}
```

Notes:

- `mounted` guard prevents hydration mismatch (server can't know the theme)
- `div className="size-8"` placeholder matches the button size to prevent layout
  shift
- Firefox fallback: `!document.startViewTransition` → instant toggle, no error

- [ ] **Commit**

```bash
git add src/components/layout/theme-toggle.tsx
git commit -m "feat: add ThemeToggle with View Transition circular reveal"
```

---

### Task 7: Add ThemeToggle to topbar

**Files:**

- Modify: `src/components/layout/topbar.tsx`

- [ ] **Replace** the topbar with:

```tsx
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";
import { UserMenu } from "./user-menu";
import { CommandSearch } from "./command-search";
import { NotificationDropdown } from "./notification-dropdown";
import { ThemeToggle } from "./theme-toggle";

export async function Topbar() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Profile | null = null;

  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    profile = data as Profile | null;
  }

  const businessName = profile?.business_name || "My Business";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between px-8 bg-background/80 backdrop-blur-md">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {businessName}
        </h1>
      </div>

      <div className="flex items-center gap-6">
        <CommandSearch />

        <div className="flex items-center gap-4 text-muted-foreground">
          <ThemeToggle />
          <NotificationDropdown userId={user?.id ?? ""} />
          {profile
            ? <UserMenu profile={profile} />
            : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-medium ring-2 ring-primary/20">
                ?
              </div>
            )}
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Verify** in browser:
  1. Toggle appears between notifications and user menu
  2. Clicking triggers circular reveal animation expanding from button position
  3. Sun icon shown in dark mode, moon in light mode
  4. Theme persists across page navigation and refresh

- [ ] **Commit**

```bash
git add src/components/layout/topbar.tsx
git commit -m "feat: add ThemeToggle to topbar"
```

---

## Verification Checklist

- [ ] Light mode: white bg, zinc-dark text, zinc-200 borders, lavender-blue
      accent
- [ ] Dark mode: `#09090b` bg, `#18181b` sidebar, `#fafafa` text, `#b8c3ff`
      accent
- [ ] Cards are transparent with border only in both modes
- [ ] Circular reveal animation triggers from exact click position
- [ ] Firefox: instant toggle, no console errors
- [ ] No hydration warnings in console
- [ ] Theme persists on hard refresh (stored in cookie by `next-themes`)
