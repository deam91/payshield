# PayShield Motion System & Heroicons Migration - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a comprehensive Framer Motion animation system and migrate all
icons from Lucide React to Heroicons across the entire PayShield app.

**Architecture:** Centralized motion config (`lib/motion.ts`) with shared
easing/duration/variant presets, reusable animated wrapper components
(`components/ui/motion/`), and a `useReducedMotion` hook. Heroicons replace
Lucide React with outline/solid/mini style rules. Task board gains drag-and-drop
via `@dnd-kit`.

**Tech Stack:** Next.js 16, React 19, Framer Motion, Heroicons, @dnd-kit,
Tailwind CSS v4, Base UI

**Important:** The project's AGENTS.md warns: "This is NOT the Next.js you
know." Before writing any Next.js code, check `node_modules/next/dist/docs/` for
current API conventions.

**Base path:** All file paths are relative to `payshield/` (full path:
`/Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield/`)

---

## Task 1: Install Dependencies

**Files:**

- Modify: `package.json`

- [ ] **Step 1: Install new packages**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm install framer-motion @heroicons/react @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

- [ ] **Step 2: Verify installation**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
node -e "require('framer-motion'); require('@heroicons/react/24/outline'); require('@dnd-kit/core'); console.log('All packages OK')"
```

Expected: `All packages OK`

- [ ] **Step 3: Verify the app still builds**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build
```

Expected: Build succeeds with no new errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add package.json package-lock.json
git commit -m "chore: install framer-motion, heroicons, and dnd-kit"
```

---

## Task 2: Motion System Foundation - Config & Hook

**Files:**

- Create: `src/lib/motion.ts`
- Create: `src/hooks/use-reduced-motion.ts`

- [ ] **Step 1: Create the central motion config**

Create `src/lib/motion.ts`:

```typescript
import type { Transition, Variants } from "framer-motion";

// --- Easing ---
export const easing = {
  smooth: [0.25, 0.1, 0.25, 1.0] as const,
  smoothOut: [0, 0, 0.25, 1.0] as const,
  smoothIn: [0.25, 0, 1.0, 1.0] as const,
};

export const spring = {
  default: { type: "spring" as const, stiffness: 300, damping: 30 },
  gentle: { type: "spring" as const, stiffness: 200, damping: 25 },
  snappy: { type: "spring" as const, stiffness: 400, damping: 35 },
};

// --- Durations ---
export const duration = {
  fast: 0.15,
  normal: 0.25,
  slow: 0.4,
  stagger: 0.06,
};

// --- Transitions ---
export const transition: Record<string, Transition> = {
  smooth: { duration: duration.normal, ease: easing.smooth },
  smoothIn: { duration: duration.normal, ease: easing.smoothIn },
  smoothOut: { duration: duration.normal, ease: easing.smoothOut },
  fast: { duration: duration.fast, ease: easing.smooth },
  slow: { duration: duration.slow, ease: easing.smooth },
  spring: spring.default,
};

// --- Variants ---
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.smooth },
};

export const fadeOut: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 0, transition: transition.smoothOut },
};

export const slideUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: transition.smooth },
};

export const slideDown: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: { opacity: 1, y: 0, transition: transition.smooth },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 16 },
  visible: { opacity: 1, x: 0, transition: transition.smooth },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -16 },
  visible: { opacity: 1, x: 0, transition: transition.smooth },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: transition.smooth },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: duration.stagger,
      delayChildren: 0,
    },
  },
};

export const listItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.normal, ease: easing.smooth },
  },
};

// --- Reduced motion helpers ---
export const noMotion: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0 } },
};

export const noMotionContainer: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0, staggerChildren: 0 } },
};
```

- [ ] **Step 2: Create the reduced motion hook**

Create `src/hooks/use-reduced-motion.ts`:

```typescript
"use client";

import { useReducedMotion as useFramerReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { noMotion, noMotionContainer } from "@/lib/motion";

export function useReducedMotion() {
  const prefersReduced = useFramerReducedMotion();

  function resolveVariants(variants: Variants, isContainer = false): Variants {
    if (prefersReduced) {
      return isContainer ? noMotionContainer : noMotion;
    }
    return variants;
  }

  return { prefersReduced: prefersReduced ?? false, resolveVariants };
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npx tsc --noEmit --pretty 2>&1 | head -20
```

Expected: No errors in `motion.ts` or `use-reduced-motion.ts`.

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/lib/motion.ts src/hooks/use-reduced-motion.ts
git commit -m "feat: add centralized motion config and reduced motion hook"
```

---

## Task 3: Animated Wrapper Components

**Files:**

- Create: `src/components/ui/motion/fade-in.tsx`
- Create: `src/components/ui/motion/slide-in.tsx`
- Create: `src/components/ui/motion/stagger-list.tsx`
- Create: `src/components/ui/motion/page-transition.tsx`
- Create: `src/components/ui/motion/animated-card.tsx`
- Create: `src/components/ui/motion/count-up.tsx`
- Create: `src/components/ui/motion/index.ts`

- [ ] **Step 1: Create FadeIn component**

Create `src/components/ui/motion/fade-in.tsx`:

```typescript
"use client";

import { type HTMLMotionProps, motion } from "framer-motion";
import { duration, easing, fadeIn, noMotion } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface FadeInProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  delay?: number;
  duration?: number;
}

export function FadeIn({
  delay = 0,
  duration: customDuration,
  children,
  ...props
}: FadeInProps) {
  const { prefersReduced } = useReducedMotion();

  const variants = prefersReduced ? noMotion : {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: customDuration ?? duration.normal,
        ease: easing.smooth,
        delay,
      },
    },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      {...props}
    >
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 2: Create SlideIn component**

Create `src/components/ui/motion/slide-in.tsx`:

```typescript
"use client";

import { type HTMLMotionProps, motion } from "framer-motion";
import { duration as dur, easing, noMotion } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

type Direction = "up" | "down" | "left" | "right";

const offsets: Record<Direction, { x?: number; y?: number }> = {
  up: { y: 12 },
  down: { y: -12 },
  left: { x: -16 },
  right: { x: 16 },
};

interface SlideInProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  from?: Direction;
  delay?: number;
  distance?: number;
}

export function SlideIn({
  from = "up",
  delay = 0,
  distance,
  children,
  ...props
}: SlideInProps) {
  const { prefersReduced } = useReducedMotion();

  const offset = offsets[from];
  const hidden = {
    opacity: 0,
    ...(offset.x !== undefined
      ? { x: distance ?? offset.x }
      : { y: distance ?? offset.y }),
  };

  const variants = prefersReduced ? noMotion : {
    hidden,
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: dur.normal,
        ease: easing.smooth,
        delay,
      },
    },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      {...props}
    >
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 3: Create StaggerList component**

Create `src/components/ui/motion/stagger-list.tsx`:

```typescript
"use client";

import { type HTMLMotionProps, motion } from "framer-motion";
import {
  duration,
  listItem,
  noMotion,
  noMotionContainer,
  staggerContainer,
} from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface StaggerListProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  stagger?: number;
  delay?: number;
}

export function StaggerList({
  stagger = duration.stagger,
  delay = 0,
  children,
  ...props
}: StaggerListProps) {
  const { prefersReduced } = useReducedMotion();

  const containerVariants = prefersReduced ? noMotionContainer : {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren: delay,
      },
    },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      {...props}
    >
      {children}
    </motion.div>
  );
}

// Re-export listItem for children to use
export function StaggerItem({
  children,
  ...props
}: Omit<HTMLMotionProps<"div">, "variants">) {
  const { prefersReduced } = useReducedMotion();
  return (
    <motion.div variants={prefersReduced ? noMotion : listItem} {...props}>
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 4: Create PageTransition component**

Create `src/components/ui/motion/page-transition.tsx`:

```typescript
"use client";

import { type HTMLMotionProps, motion } from "framer-motion";
import { duration, easing, noMotion } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface PageTransitionProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  /** Key by pathname to re-trigger on route change */
  transitionKey?: string;
}

export function PageTransition({
  transitionKey,
  children,
  ...props
}: PageTransitionProps) {
  const { prefersReduced } = useReducedMotion();

  const variants = prefersReduced ? noMotion : {
    hidden: { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: duration.slow,
        ease: easing.smooth,
      },
    },
  };

  return (
    <motion.div
      key={transitionKey}
      initial="hidden"
      animate="visible"
      variants={variants}
      {...props}
    >
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 5: Create AnimatedCard component**

Create `src/components/ui/motion/animated-card.tsx`:

```typescript
"use client";

import { type HTMLMotionProps, motion } from "framer-motion";
import { duration, easing, spring as springConfig } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface AnimatedCardProps extends HTMLMotionProps<"div"> {}

export function AnimatedCard({ children, ...props }: AnimatedCardProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <motion.div
      whileHover={prefersReduced ? undefined : {
        y: -2,
        boxShadow: "0 4px 12px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)",
        transition: {
          duration: duration.normal,
          ease: easing.smooth,
        },
      }}
      whileTap={prefersReduced
        ? undefined
        : { scale: 0.98, transition: springConfig.default }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
```

- [ ] **Step 6: Create CountUp component**

Create `src/components/ui/motion/count-up.tsx`:

```typescript
"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface CountUpProps {
  from?: number;
  to: number;
  duration?: number;
  format?: (value: number) => string;
  className?: string;
}

export function CountUp({
  from = 0,
  to,
  duration: animDuration = 0.5,
  format = (v) => String(Math.round(v)),
  className,
}: CountUpProps) {
  const { prefersReduced } = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? to : from);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(to);
      return;
    }

    const startTime = performance.now();
    const delta = to - from;
    const durationMs = animDuration * 1000;

    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + delta * eased);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [from, to, animDuration, prefersReduced]);

  return <span className={className}>{format(display)}</span>;
}
```

- [ ] **Step 7: Create barrel export**

Create `src/components/ui/motion/index.ts`:

```typescript
export { FadeIn } from "./fade-in";
export { SlideIn } from "./slide-in";
export { StaggerItem, StaggerList } from "./stagger-list";
export { PageTransition } from "./page-transition";
export { AnimatedCard } from "./animated-card";
export { CountUp } from "./count-up";
```

- [ ] **Step 8: Verify TypeScript compiles**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npx tsc --noEmit --pretty 2>&1 | head -20
```

Expected: No errors.

- [ ] **Step 9: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/ui/motion/
git commit -m "feat: add animated wrapper components (FadeIn, SlideIn, StaggerList, PageTransition, AnimatedCard, CountUp)"
```

---

## Task 4: Heroicons Migration - Icon Map & Layout Components

**Files:**

- Create: `src/lib/icon-map.ts`
- Modify: `src/components/layout/nav-items.ts`
- Modify: `src/components/layout/sidebar.tsx`
- Modify: `src/components/layout/topbar.tsx`
- Modify: `src/components/layout/user-menu.tsx`
- Modify: `src/components/layout/notification-dropdown.tsx`
- Modify: `src/components/layout/command-search.tsx`

- [ ] **Step 1: Create the icon mapping reference**

Create `src/lib/icon-map.ts` (reference file documenting the complete Lucide →
Heroicons mapping):

```typescript
/**
 * Lucide React → Heroicons mapping reference.
 *
 * Style rules:
 *   Outline (24px) - @heroicons/react/24/outline - nav, topbar, form icons, table actions
 *   Solid (24px)   - @heroicons/react/24/solid   - active nav, status indicators, emphasis
 *   Mini (20px)    - @heroicons/react/20/solid    - badges, table cells, dropdown items
 *
 * This file is a reference only. Each component imports directly from @heroicons/react.
 */
export const iconMap = {
  // Lucide name → Heroicons name (import from @heroicons/react/24/outline unless noted)
  AlertTriangle: "ExclamationTriangleIcon",
  Archive: "ArchiveBoxIcon",
  ArrowLeft: "ArrowLeftIcon",
  ArrowRight: "ArrowRightIcon",
  Bell: "BellIcon",
  Briefcase: "BriefcaseIcon",
  Calendar: "CalendarIcon",
  Check: "CheckIcon",
  CheckCircle: "CheckCircleIcon",
  CheckSquare: "ClipboardDocumentCheckIcon",
  ChevronDown: "ChevronDownIcon",
  ChevronLeft: "ChevronLeftIcon",
  ChevronRight: "ChevronRightIcon",
  ChevronUp: "ChevronUpIcon",
  CircleCheck: "CheckCircleIcon",
  Clock: "ClockIcon",
  Copy: "DocumentDuplicateIcon",
  CreditCard: "CreditCardIcon",
  DollarSign: "CurrencyDollarIcon",
  Download: "ArrowDownTrayIcon",
  ExternalLink: "ArrowTopRightOnSquareIcon",
  Eye: "EyeIcon",
  FileSignature: "DocumentTextIcon",
  FileText: "DocumentTextIcon",
  FolderKanban: "RectangleGroupIcon",
  HelpCircle: "QuestionMarkCircleIcon",
  Info: "InformationCircleIcon",
  LayoutDashboard: "Squares2x2Icon",
  Loader2: "ArrowPathIcon", // animate with spin
  LogOut: "ArrowRightStartOnRectangleIcon",
  Mail: "EnvelopeIcon",
  OctagonX: "XCircleIcon",
  Play: "PlayIcon",
  Plus: "PlusIcon",
  Receipt: "ReceiptPercentIcon",
  RefreshCw: "ArrowPathIcon",
  RotateCcw: "ArrowUturnLeftIcon",
  ScrollText: "DocumentTextIcon",
  Search: "MagnifyingGlassIcon",
  Send: "PaperAirplaneIcon",
  Settings: "Cog6ToothIcon",
  Shield: "ShieldCheckIcon",
  ShieldCheck: "ShieldCheckIcon",
  SkipForward: "ForwardIcon",
  Square: "StopIcon",
  Trash2: "TrashIcon",
  TrendingUp: "ArrowTrendingUpIcon",
  TriangleAlert: "ExclamationTriangleIcon",
  Upload: "ArrowUpTrayIcon",
  User: "UserIcon",
  Users: "UserGroupIcon",
  X: "XMarkIcon",
  Zap: "BoltIcon",
} as const;
```

- [ ] **Step 2: Migrate nav-items.ts**

Replace the entire content of `src/components/layout/nav-items.ts`:

```typescript
import {
  BoltIcon,
  ClipboardDocumentCheckIcon,
  ClockIcon,
  Cog6ToothIcon,
  DocumentTextIcon,
  ReceiptPercentIcon,
  RectangleGroupIcon,
  Squares2x2Icon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

import {
  BoltIcon as BoltSolidIcon,
  ClipboardDocumentCheckIcon as ClipboardDocumentCheckSolidIcon,
  ClockIcon as ClockSolidIcon,
  Cog6ToothIcon as Cog6ToothSolidIcon,
  DocumentTextIcon as DocumentTextSolidIcon,
  ReceiptPercentIcon as ReceiptPercentSolidIcon,
  RectangleGroupIcon as RectangleGroupSolidIcon,
  Squares2x2Icon as Squares2x2SolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
} from "@heroicons/react/24/solid";

export const navItems = [
  {
    label: "Dashboard",
    href: "/",
    icon: Squares2x2Icon,
    activeIcon: Squares2x2SolidIcon,
  },
  {
    label: "Invoices",
    href: "/invoices",
    icon: DocumentTextIcon,
    activeIcon: DocumentTextSolidIcon,
  },
  {
    label: "Clients",
    href: "/clients",
    icon: UserGroupIcon,
    activeIcon: UserGroupSolidIcon,
  },
  {
    label: "Contracts",
    href: "/contracts",
    icon: DocumentTextIcon,
    activeIcon: DocumentTextSolidIcon,
  },
  {
    label: "Projects",
    href: "/projects",
    icon: RectangleGroupIcon,
    activeIcon: RectangleGroupSolidIcon,
  },
  { label: "Time", href: "/time", icon: ClockIcon, activeIcon: ClockSolidIcon },
  {
    label: "Tasks",
    href: "/tasks",
    icon: ClipboardDocumentCheckIcon,
    activeIcon: ClipboardDocumentCheckSolidIcon,
  },
  {
    label: "Expenses",
    href: "/expenses",
    icon: ReceiptPercentIcon,
    activeIcon: ReceiptPercentSolidIcon,
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Cog6ToothIcon,
    activeIcon: Cog6ToothSolidIcon,
  },
  {
    label: "Upgrade",
    href: "/upgrade",
    icon: BoltIcon,
    activeIcon: BoltSolidIcon,
  },
] as const;
```

- [ ] **Step 3: Migrate sidebar.tsx**

Replace the Lucide import and update the icon rendering in
`src/components/layout/sidebar.tsx`. Change the `Shield` import:

```typescript
// Replace: import { Shield } from "lucide-react";
// With:
import { ShieldCheckIcon } from "@heroicons/react/24/solid";
```

And update the logo area - change `<Shield className="size-6 text-primary" />`
to `<ShieldCheckIcon className="size-6 text-primary" />`.

Also update the nav item rendering to use `activeIcon` when active:

```typescript
// In the map callback, change:
//   <item.icon className="size-4" />
// To:
{
  isActive
    ? <item.activeIcon className="size-4" />
    : <item.icon className="size-4" />;
}
```

- [ ] **Step 4: Migrate topbar.tsx**

In `src/components/layout/topbar.tsx`, replace:

```typescript
// Replace: import { HelpCircle } from "lucide-react";
// With:
import { QuestionMarkCircleIcon } from "@heroicons/react/24/outline";
```

Change `<HelpCircle className="size-5" />` to
`<QuestionMarkCircleIcon className="size-5" />`.

- [ ] **Step 5: Migrate user-menu.tsx**

In `src/components/layout/user-menu.tsx`, replace:

```typescript
// Replace: import { User, Settings, LogOut } from "lucide-react";
// With:
import {
  ArrowRightStartOnRectangleIcon,
  Cog6ToothIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
```

Replace all usages: `<User` → `<UserIcon`, `<Settings` → `<Cog6ToothIcon`,
`<LogOut` → `<ArrowRightStartOnRectangleIcon`.

- [ ] **Step 6: Migrate notification-dropdown.tsx**

In `src/components/layout/notification-dropdown.tsx`, replace:

```typescript
// Replace: import { Bell } from "lucide-react";
// With:
import { BellIcon } from "@heroicons/react/24/outline";
```

Replace `<Bell className="size-5" />` with `<BellIcon className="size-5" />`.

- [ ] **Step 7: Migrate command-search.tsx**

In `src/components/layout/command-search.tsx`, replace:

```typescript
// Replace:
// import { Receipt, Users, FileSignature, FolderKanban, CheckSquare, CreditCard } from "lucide-react";
// With:
import {
  ClipboardDocumentCheckIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ReceiptPercentIcon,
  RectangleGroupIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
```

Replace all icon usages to match (e.g. `<Receipt` → `<ReceiptPercentIcon`,
etc.).

- [ ] **Step 8: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

Expected: Build succeeds. No `lucide-react` imports remain in layout components.

- [ ] **Step 9: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/lib/icon-map.ts src/components/layout/
git commit -m "feat: migrate layout components from Lucide React to Heroicons"
```

---

## Task 5: Heroicons Migration - UI Components

**Files:**

- Modify: `src/components/ui/dialog.tsx`
- Modify: `src/components/ui/sheet.tsx`
- Modify: `src/components/ui/accordion.tsx`
- Modify: `src/components/ui/calendar.tsx`
- Modify: `src/components/ui/checkbox.tsx`
- Modify: `src/components/ui/command.tsx`
- Modify: `src/components/ui/dropdown-menu.tsx`
- Modify: `src/components/ui/select.tsx`
- Modify: `src/components/ui/sonner.tsx`

- [ ] **Step 1: Migrate dialog.tsx**

Replace `import { XIcon } from "lucide-react"` with
`import { XMarkIcon } from "@heroicons/react/24/outline"`. Replace all `<XIcon`
with `<XMarkIcon`.

- [ ] **Step 2: Migrate sheet.tsx**

Same as dialog: replace `XIcon` from lucide-react with `XMarkIcon` from
`@heroicons/react/24/outline`.

- [ ] **Step 3: Migrate accordion.tsx**

Replace:

```typescript
// Replace: import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
// With:
import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
```

Note: Heroicons uses the same names for these chevrons, only the import source
changes.

- [ ] **Step 4: Migrate calendar.tsx**

Replace:

```typescript
// Replace: import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react";
// With:
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
```

- [ ] **Step 5: Migrate checkbox.tsx**

Replace:

```typescript
// Replace: import { CheckIcon } from "lucide-react";
// With:
import { CheckIcon } from "@heroicons/react/24/outline";
```

- [ ] **Step 6: Migrate command.tsx**

Replace:

```typescript
// Replace: import { SearchIcon, CheckIcon } from "lucide-react";
// With:
import { CheckIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
```

Replace `<SearchIcon` with `<MagnifyingGlassIcon`.

- [ ] **Step 7: Migrate dropdown-menu.tsx**

Replace:

```typescript
// Replace: import { ChevronRightIcon, CheckIcon } from "lucide-react";
// With:
import { CheckIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
```

- [ ] **Step 8: Migrate select.tsx**

Replace:

```typescript
// Replace: import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from "lucide-react";
// With:
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@heroicons/react/24/outline";
```

- [ ] **Step 9: Migrate sonner.tsx**

Replace:

```typescript
// Replace:
// import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react";
// With:
import {
  ArrowPathIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
```

Update all icon usages: `CircleCheckIcon` → `CheckCircleIcon`, `InfoIcon` →
`InformationCircleIcon`, `TriangleAlertIcon` → `ExclamationTriangleIcon`,
`OctagonXIcon` → `XCircleIcon`, `Loader2Icon` → `ArrowPathIcon` (add
`animate-spin` class to ArrowPathIcon where Loader2Icon was used).

- [ ] **Step 10: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 11: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/ui/
git commit -m "feat: migrate UI components from Lucide React to Heroicons"
```

---

## Task 6: Heroicons Migration - Feature Components & Pages

Migrate all remaining feature components and page-level files. After this task,
remove `lucide-react`.

**Files:** All files in `src/components/dashboard/`, `src/components/invoices/`,
`src/components/contracts/`, `src/components/tasks/`, `src/components/time/`,
`src/components/projects/`, `src/components/expenses/`,
`src/components/disclaimers/`, `src/components/account/`,
`src/components/settings/`, and all page files in `src/app/(dashboard)/`.

- [ ] **Step 1: Migrate dashboard components**

**stat-cards.tsx:** Replace
`import { DollarSign, AlertTriangle, CheckCircle, Clock, TrendingUp } from "lucide-react"`
with:

```typescript
import {
  ArrowTrendingUpIcon,
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
```

Update all usages: `DollarSign` → `CurrencyDollarIcon`, `AlertTriangle` →
`ExclamationTriangleIcon`, `CheckCircle` → `CheckCircleIcon`, `Clock` →
`ClockIcon`, `TrendingUp` → `ArrowTrendingUpIcon`.

**activity-feed.tsx:** Replace
`import { Send, Eye, CheckCircle } from "lucide-react"` with:

```typescript
import {
  CheckCircleIcon,
  EyeIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
```

Update `Send` → `PaperAirplaneIcon`, `Eye` → `EyeIcon`, `CheckCircle` →
`CheckCircleIcon`. Also update the `icon` property type from `typeof Send` to
`React.ComponentType<React.SVGProps<SVGSVGElement>>`.

**send-reminder-button.tsx:** Replace
`import { Send, Check, Loader2 } from "lucide-react"` with:

```typescript
import {
  ArrowPathIcon,
  CheckIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
```

- [ ] **Step 2: Migrate invoice components**

For each file, replace Lucide imports with Heroicons equivalents using the
mapping from `icon-map.ts`:

- **line-item-editor.tsx:** `Plus` → `PlusIcon`, `Trash2` → `TrashIcon`
- **invoice-actions.tsx:** `Send` → `PaperAirplaneIcon`, `CheckCircle` →
  `CheckCircleIcon`
- **invoice-download-button.tsx:** `Download` → `ArrowDownTrayIcon`, `Loader2` →
  `ArrowPathIcon`
- **demand-letter-dialog.tsx:** `FileText` → `DocumentTextIcon`, `Download` →
  `ArrowDownTrayIcon`, `Mail` → `EnvelopeIcon`, `Copy` →
  `DocumentDuplicateIcon`, `Check` → `CheckIcon`
- **escalation-actions.tsx:** `AlertTriangle` → `ExclamationTriangleIcon`,
  `FileText` → `DocumentTextIcon`, `SkipForward` → `ForwardIcon`
- **apply-late-fee-button.tsx:** `AlertTriangle` → `ExclamationTriangleIcon`

- [ ] **Step 3: Migrate contract components**

- **contract-download-button.tsx:** `Download` → `ArrowDownTrayIcon`, `Loader2`
  → `ArrowPathIcon`
- **contract-form.tsx:** `ArrowLeft` → `ArrowLeftIcon`, `ArrowRight` →
  `ArrowRightIcon`, `Eye` → `EyeIcon`, `Loader2` → `ArrowPathIcon`
- **contract-send-button.tsx:** `Send` → `PaperAirplaneIcon`, `Loader2` →
  `ArrowPathIcon`
- **contract-status-actions.tsx:** `ArrowRight` → `ArrowRightIcon`, `Loader2` →
  `ArrowPathIcon`
- **signing-options.tsx:** `ExternalLink` → `ArrowTopRightOnSquareIcon`,
  `Upload` → `ArrowUpTrayIcon`, `Loader2` → `ArrowPathIcon`, `Clock` →
  `ClockIcon`, `Check` → `CheckIcon`
- **template-selector.tsx:** `FileText` → `DocumentTextIcon`, `Briefcase` →
  `BriefcaseIcon`, `RefreshCw` → `ArrowPathIcon`, `ShieldCheck` →
  `ShieldCheckIcon`, `Users` → `UserGroupIcon`

- [ ] **Step 4: Migrate task, project, time, expense, and remaining components**

- **task-card.tsx:** `Play` → `PlayIcon`, `Calendar` → `CalendarIcon`
- **task-detail-client.tsx:** `Play` → `PlayIcon`
- **task-grouped-list.tsx:** `ChevronDown` → `ChevronDownIcon`, `ChevronRight` →
  `ChevronRightIcon`
- **task-sheet.tsx:** `Play` → `PlayIcon`, `Trash2` → `TrashIcon`
- **tasks-page-client.tsx:** `Plus` → `PlusIcon`, `FolderKanban` →
  `RectangleGroupIcon`
- **timer-widget.tsx:** `Play` → `PlayIcon`, `Square` → `StopIcon`
- **time-entry-form.tsx:** `Plus` → `PlusIcon`
- **expense-table.tsx:** `ExternalLink` → `ArrowTopRightOnSquareIcon`
- **project-quick-create.tsx:** `Plus` → `PlusIcon`
- **project-status-actions.tsx:** `CheckCircle` → `CheckCircleIcon`, `RotateCcw`
  → `ArrowUturnLeftIcon`, `Archive` → `ArchiveBoxIcon`, `Loader2` →
  `ArrowPathIcon`
- **disclaimer-banner.tsx:** `AlertTriangle` → `ExclamationTriangleIcon`

All imports come from `@heroicons/react/24/outline` unless the icon is used for
emphasis/active state (then use `@heroicons/react/24/solid`).

- [ ] **Step 5: Migrate page-level files**

For all page files in `src/app/(dashboard)/` that import from `lucide-react`,
update the imports using the same mapping. Key files:

- **page.tsx (dashboard):** `Plus` → `PlusIcon`, `Play` → `PlayIcon`, `Receipt`
  → `ReceiptPercentIcon`
- **clients/page.tsx:** `Plus` → `PlusIcon`
- **contracts/page.tsx:** `Plus` → `PlusIcon`
- **contracts/[id]/page.tsx:** `ArrowLeft` → `ArrowLeftIcon`
- **expenses/page.tsx:** `Plus` → `PlusIcon`, `Download` → `ArrowDownTrayIcon`
- **help/page.tsx:** `HelpCircle` → `QuestionMarkCircleIcon`
- **invoices/page.tsx:** `Plus` → `PlusIcon`, `Download` → `ArrowDownTrayIcon`
- **invoices/[id]/page.tsx:** `ArrowLeft` → `ArrowLeftIcon`, `Eye` → `EyeIcon`
- **projects/page.tsx:** `Plus` → `PlusIcon`, `FolderKanban` →
  `RectangleGroupIcon`
- **tasks/[id]/page.tsx:** `Clock` → `ClockIcon`, `CheckSquare` →
  `ClipboardDocumentCheckIcon`, `ExternalLink` → `ArrowTopRightOnSquareIcon`
- **time/page.tsx:** `Download` → `ArrowDownTrayIcon`, `FolderKanban` →
  `RectangleGroupIcon`
- **upgrade/page.tsx:** `Check` → `CheckIcon`, `Zap` → `BoltIcon`

- [ ] **Step 6: Verify no lucide-react imports remain**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
grep -r "from ['\"]lucide-react" src/ --include="*.ts" --include="*.tsx" | head -20
```

Expected: No matches.

- [ ] **Step 7: Remove lucide-react**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm uninstall lucide-react
```

- [ ] **Step 8: Full build verification**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build
```

Expected: Build succeeds with zero `lucide-react` references.

- [ ] **Step 9: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add -A
git commit -m "feat: complete Heroicons migration, remove lucide-react"
```

---

## Task 7: Page Transitions & Sidebar Animations

**Files:**

- Modify: `src/app/(dashboard)/layout.tsx`
- Create: `src/components/layout/dashboard-shell.tsx` (client component wrapper)
- Modify: `src/components/layout/sidebar.tsx`

- [ ] **Step 1: Create client-side dashboard shell**

The layout is a Server Component, so we need a client wrapper for animations.
Create `src/components/layout/dashboard-shell.tsx`:

```typescript
"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@/components/ui/motion";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <PageTransition transitionKey={pathname}>
      {children}
    </PageTransition>
  );
}
```

- [ ] **Step 2: Integrate into dashboard layout**

Modify `src/app/(dashboard)/layout.tsx`. Add the import and wrap `{children}`:

```typescript
import { DashboardShell } from "@/components/layout/dashboard-shell";
```

Change:

```tsx
<main className="p-6">{children}</main>;
```

To:

```tsx
<main className="p-6">
  <DashboardShell>{children}</DashboardShell>
</main>;
```

- [ ] **Step 3: Add sidebar active indicator animation**

Modify `src/components/layout/sidebar.tsx`. Add Framer Motion import and
animated active indicator:

```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheckIcon } from "@heroicons/react/24/solid";
import { cn } from "@/lib/utils";
import { duration, easing, spring } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { navItems } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  const { prefersReduced } = useReducedMotion();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-background md:flex antialiased text-sm font-medium tracking-tight">
      <div className="px-6 py-6">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="size-6 text-primary" />
          <span className="text-xl font-bold tracking-tight text-foreground">
            PayShield
          </span>
        </div>
        <span className="mt-1 block text-[10px] text-primary/60 font-medium tracking-[0.2em] uppercase pl-8">
          The Sovereign Ledger
        </span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {navItems.map((item) => {
          const isActive = item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

          const Icon = isActive ? item.activeIcon : item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent",
              )}
            >
              {isActive && (
                <motion.div
                  layoutId={prefersReduced ? undefined : "nav-indicator"}
                  className="absolute inset-0 rounded-lg bg-card shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                  transition={prefersReduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                <motion.span
                  whileHover={prefersReduced ? undefined : { scale: 1.1 }}
                  transition={{ duration: duration.fast }}
                >
                  <Icon className="size-4" />
                </motion.span>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto p-4 mx-3 mb-3 bg-card rounded-xl">
        <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2">
          Usage
        </p>
        <div className="h-1.5 w-full bg-surface-highest rounded-full overflow-hidden">
          <div className="h-full bg-primary w-3/4" />
        </div>
        <Link
          href="/upgrade"
          className="mt-4 block w-full py-2 bg-primary text-primary-foreground font-bold rounded-lg text-xs text-center hover:opacity-90 transition-opacity"
        >
          Upgrade to Pro
        </Link>
      </div>
    </aside>
  );
}
```

- [ ] **Step 4: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 5: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/app/\(dashboard\)/layout.tsx src/components/layout/dashboard-shell.tsx src/components/layout/sidebar.tsx
git commit -m "feat: add page transitions and animated sidebar active indicator"
```

---

## Task 8: Dashboard Animations

**Files:**

- Modify: `src/components/dashboard/stat-cards.tsx`
- Modify: `src/components/dashboard/overdue-list.tsx`
- Modify: `src/components/dashboard/activity-feed.tsx`

- [ ] **Step 1: Animate stat cards with stagger + CountUp**

Replace `src/components/dashboard/stat-cards.tsx` content. Add `"use client"`
directive, import motion components, and wrap each card:

```typescript
"use client";

import { formatCurrency } from "@/lib/utils";
import {
  ArrowTrendingUpIcon,
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { CountUp, StaggerItem, StaggerList } from "@/components/ui/motion";

interface StatCardsProps {
  outstanding: number;
  overdue: number;
  overdueCount?: number;
  paidThisMonth: number;
  paidTarget?: number;
  hoursThisWeek: number;
  billableHours?: number;
  currency?: string;
}

const stats = [
  {
    key: "outstanding" as const,
    label: "Outstanding",
    icon: CurrencyDollarIcon,
    accent: "border-primary",
    valueColor: "text-primary",
    showPing: false,
  },
  {
    key: "overdue" as const,
    label: "Overdue",
    icon: ExclamationTriangleIcon,
    accent: "border-destructive",
    valueColor: "text-destructive",
    showPing: true,
  },
  {
    key: "paidThisMonth" as const,
    label: "Paid This Month",
    icon: CheckCircleIcon,
    accent: "border-tertiary",
    valueColor: "text-tertiary",
    showPing: false,
  },
  {
    key: "hoursThisWeek" as const,
    label: "Hours This Week",
    icon: ClockIcon,
    accent: "border-outline",
    valueColor: "text-foreground",
    showPing: false,
  },
] as const;

export function StatCards({
  outstanding,
  overdue,
  overdueCount = 0,
  paidThisMonth,
  paidTarget = 10000,
  hoursThisWeek,
  billableHours,
  currency = "USD",
}: StatCardsProps) {
  const values = { outstanding, overdue, paidThisMonth, hoursThisWeek };

  const currencyFormatter = (v: number) => formatCurrency(v, currency);
  const hoursFormatter = (v: number) => `${v.toFixed(1)}h`;

  function getSubtext(key: string) {
    switch (key) {
      case "outstanding":
        return (
          <span className="flex items-center gap-1">
            <ArrowTrendingUpIcon className="size-3" /> 12% from last month
          </span>
        );
      case "overdue":
        return overdueCount > 0
          ? `${overdueCount} invoice${
            overdueCount === 1 ? "" : "s"
          } require attention`
          : null;
      case "paidThisMonth":
        return `Target: ${formatCurrency(paidTarget, currency)}`;
      case "hoursThisWeek":
        return billableHours != null
          ? `Billable: ${billableHours.toFixed(1)}h`
          : null;
      default:
        return null;
    }
  }

  return (
    <StaggerList className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const value = values[stat.key];
        const subtext = getSubtext(stat.key);

        return (
          <StaggerItem
            key={stat.key}
            className={`bg-card p-6 rounded-xl border-l-4 ${stat.accent} transition-shadow hover:-translate-y-0.5 hover:shadow-lg`}
            style={{ transition: "transform 0.2s ease, box-shadow 0.2s ease" }}
          >
            <div className="flex justify-between items-start mb-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                {stat.label}
              </p>
              {stat.showPing && overdue > 0
                ? (
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive" />
                  </div>
                )
                : <Icon className={`size-5 ${stat.valueColor}`} />}
            </div>
            <p
              className={`text-3xl font-bold tracking-tight ${stat.valueColor}`}
            >
              <CountUp
                to={value}
                duration={0.5}
                format={stat.key === "hoursThisWeek"
                  ? hoursFormatter
                  : currencyFormatter}
              />
            </p>
            {subtext && (
              <p
                className={`text-[10px] mt-2 ${
                  stat.key === "overdue"
                    ? "text-destructive/80 font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {subtext}
              </p>
            )}
          </StaggerItem>
        );
      })}
    </StaggerList>
  );
}
```

- [ ] **Step 2: Animate overdue list rows**

Add stagger animation to `src/components/dashboard/overdue-list.tsx`. Add
`"use client"` directive, import `StaggerList` and `StaggerItem` from motion
components. Wrap `<tbody>` with `StaggerList` using `as="tbody"` approach -
since `StaggerList` renders a `div`, instead wrap the row mapping with
`motion.tr` variants directly:

Import at top:

```typescript
"use client";
import { motion } from "framer-motion";
import {
  listItem,
  noMotion,
  noMotionContainer,
  staggerContainer,
} from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
```

Wrap the `<tbody>` with a `motion.tbody` using `staggerContainer` variants:

```tsx
<motion.tbody
  className="divide-y divide-white/5"
  initial="hidden"
  animate="visible"
  variants={prefersReduced ? noMotionContainer : staggerContainer}
>
```

Replace each `<tr>` with
`<motion.tr variants={prefersReduced ? noMotion : listItem}>`.

- [ ] **Step 3: Animate activity feed items**

Add stagger animation to `src/components/dashboard/activity-feed.tsx`. Add
`"use client"` directive (it's a Server Component currently used from a Server
Component page). Import motion components and wrap the activities list:

Import:

```typescript
"use client";
import { motion } from "framer-motion";
import {
  duration,
  noMotion,
  noMotionContainer,
  slideInLeft,
  staggerContainer,
} from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
```

Wrap the activity items container with `motion.div` using stagger, and each item
with `motion.div` using `slideInLeft` variants.

- [ ] **Step 4: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 5: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/dashboard/
git commit -m "feat: add dashboard animations (stat card stagger, CountUp, overdue/activity stagger)"
```

---

## Task 9: Dialog, Sheet & Overlay Animations

**Files:**

- Modify: `src/components/ui/dialog.tsx`
- Modify: `src/components/ui/sheet.tsx`
- Modify: `src/components/ui/popover.tsx`
- Modify: `src/components/ui/dropdown-menu.tsx`

- [ ] **Step 1: Add Framer Motion to dialog overlay and content**

In `src/components/ui/dialog.tsx`, add `motion` and `AnimatePresence` imports
from `framer-motion`. Replace the `DialogOverlay` background `div` with
`motion.div` that has `fadeIn` animation. Replace `DialogContent` popup with
`motion.div` inside the `DialogPrimitive.Popup` that animates with `scaleIn`:

Add import:

```typescript
import { AnimatePresence, motion } from "framer-motion";
import { duration, easing } from "@/lib/motion";
```

Update `DialogOverlay` - remove the Tailwind `data-open:animate-in` classes and
add Framer Motion props:

```tsx
function DialogOverlay(
  { className, ...props }: DialogPrimitive.Backdrop.Props,
) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 supports-backdrop-filter:backdrop-blur-xs",
        className,
      )}
      {...props}
    />
  );
}
```

Update `DialogContent` - remove `data-open:animate-in` /
`data-closed:animate-out` Tailwind animation classes from the Popup className.
The Base UI `data-open`/`data-closed` still control mount/unmount; the
animations are now handled by CSS transition on the popup itself. For a smooth
approach, keep the existing CSS transitions but refine the timing to match our
motion config by updating `duration-100` to `duration-200` and ensuring
`zoom-in-95`/`zoom-out-95` + `fade-in-0`/`fade-out-0` remain.

Actually, since Base UI handles its own open/close lifecycle, it's cleaner to
keep using CSS transitions for these primitives and just refine them. Update the
classes:

In `DialogOverlay`, change `duration-100` to `duration-200`.

In `DialogContent` popup, change `duration-100` to `duration-200`.

- [ ] **Step 2: Refine sheet animations**

In `src/components/ui/sheet.tsx`, update the `SheetOverlay` duration from
`duration-150` to `duration-200`, and `SheetContent` from `duration-200` to
`duration-300` with the `ease-[cubic-bezier(0.25,0.1,0.25,1)]` class to match
our smooth easing.

In `SheetContent`, change:

```
transition duration-200 ease-in-out
```

To:

```
transition duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]
```

- [ ] **Step 3: Refine popover animations**

In `src/components/ui/popover.tsx`, change `duration-100` to `duration-150` in
the `PopoverContent` className.

- [ ] **Step 4: Refine dropdown menu animations**

In `src/components/ui/dropdown-menu.tsx`, find the Popup component and update
`duration-100` to `duration-150`.

- [ ] **Step 5: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 6: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/ui/dialog.tsx src/components/ui/sheet.tsx src/components/ui/popover.tsx src/components/ui/dropdown-menu.tsx
git commit -m "feat: refine overlay animations with smoother easing and timing"
```

---

## Task 10: Tabs & Accordion Animations

**Files:**

- Modify: `src/components/ui/tabs.tsx`
- Modify: `src/components/ui/accordion.tsx`

- [ ] **Step 1: Add animated tab indicator**

In `src/components/ui/tabs.tsx`, add a `motion.div` with
`layoutId="tab-indicator"` inside the active tab trigger. Add `"use client"` is
already present. Import:

```typescript
import { motion } from "framer-motion";
import { spring } from "@/lib/motion";
```

In `TabsTrigger`, add an absolutely positioned `motion.div` that renders when
the tab is active (using data attribute). Since Base UI uses `data-active`
attribute, we can use a ref + state approach. However, the simplest approach is
to add the `motion.div` inside the trigger and show it conditionally via CSS -
but `layoutId` needs React conditional rendering.

Alternative approach: Keep the existing CSS `after:` pseudo-element for the line
variant indicator, and add a `transition-all duration-200` to make the CSS
indicator slide smoothly. The pseudo-element approach is actually cleaner for
this case since we can't easily access the active state in a composable way.

Update `TabsTrigger` className - add `after:transition-all after:duration-200`
to the existing after pseudo-element classes.

- [ ] **Step 2: Add Framer Motion height animation to accordion**

In `src/components/ui/accordion.tsx`, replace the CSS
`data-open:animate-accordion-down data-closed:animate-accordion-up` with Framer
Motion animated height. Import:

```typescript
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { duration, easing } from "@/lib/motion";
```

Remove the `ChevronUpIcon` import - we'll rotate a single `ChevronDownIcon`
instead.

Replace `AccordionTrigger` icon section:

```tsx
<motion.span
  data-slot="accordion-trigger-icon"
  className="pointer-events-none shrink-0 ml-auto"
  animate={{ rotate: /* will be controlled by parent expanded state */ }}
>
  <ChevronDownIcon className="size-4 text-muted-foreground" />
</motion.span>
```

Since Base UI accordion manages expanded state via `data-open`/`data-closed`
attributes and CSS, the simplest approach is to use CSS rotation:

Replace the two chevron icons with a single one that rotates:

```tsx
<ChevronDownIcon
  data-slot="accordion-trigger-icon"
  className="pointer-events-none shrink-0 size-4 text-muted-foreground transition-transform duration-200 group-aria-expanded/accordion-trigger:rotate-180"
/>;
```

For the content panel, keep the existing Base UI height animation (it uses
`--accordion-panel-height` CSS variable) but ensure smooth timing by adding
`transition-[height] duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]` to the
panel.

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/ui/tabs.tsx src/components/ui/accordion.tsx
git commit -m "feat: add smooth tab indicator and accordion height animations"
```

---

## Task 11: Button Press & Loading Animations

**Files:**

- Modify: `src/components/ui/button.tsx`
- Modify: `src/components/dashboard/send-reminder-button.tsx`

- [ ] **Step 1: Add press animation to button**

In `src/components/ui/button.tsx`, the button already has
`active:not-aria-[haspopup]:translate-y-px` for a press effect. Enhance it with
a scale transform. Add to the base CVA class:

Change:

```
active:not-aria-[haspopup]:translate-y-px
```

To:

```
active:not-aria-[haspopup]:translate-y-px active:not-aria-[haspopup]:scale-[0.97]
```

This gives the button a subtle press-down + scale effect using pure CSS, which
is more performant than Framer Motion for this micro-interaction.

- [ ] **Step 2: Add loading/success animation to send-reminder-button**

Read the current `send-reminder-button.tsx`, then update it with animated
loading and success states using Framer Motion's `AnimatePresence`:

Import:

```typescript
import { AnimatePresence, motion } from "framer-motion";
```

Wrap the button content (icon + text) with `AnimatePresence mode="wait"` and
render different `motion.span` elements based on state (idle/loading/success),
each with fadeIn/fadeOut transitions.

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/ui/button.tsx src/components/dashboard/send-reminder-button.tsx
git commit -m "feat: add button press scale and loading/success state animations"
```

---

## Task 12: Line Item Editor Animations

**Files:**

- Modify: `src/components/invoices/line-item-editor.tsx`

- [ ] **Step 1: Add AnimatePresence for line item add/remove**

Read the current `line-item-editor.tsx` and wrap the line items list with
`AnimatePresence`. Each line item row gets `motion.div` (or `motion.tr` if
table-based) with:

- Enter: `slideUp` variant (opacity 0→1, y: 12→0)
- Exit: fade out + height collapse

Import:

```typescript
import { AnimatePresence, motion } from "framer-motion";
import { duration, easing } from "@/lib/motion";
```

Wrap the items mapping:

```tsx
<AnimatePresence initial={false}>
  {lineItems.map((item, index) => (
    <motion.div
      key={item.id ?? index}
      initial={{ opacity: 0, height: 0, y: 12 }}
      animate={{ opacity: 1, height: "auto", y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: duration.normal, ease: easing.smooth }}
      className="overflow-hidden"
    >
      {/* existing row content */}
    </motion.div>
  ))}
</AnimatePresence>;
```

- [ ] **Step 2: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 3: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/invoices/line-item-editor.tsx
git commit -m "feat: add line item add/remove animations with AnimatePresence"
```

---

## Task 13: Task Board Drag & Drop

**Files:**

- Modify: `src/components/tasks/task-board.tsx`
- Modify: `src/components/tasks/task-board-card.tsx`

- [ ] **Step 1: Add @dnd-kit to task board**

Rewrite `src/components/tasks/task-board.tsx` to use `@dnd-kit`:

```typescript
"use client";

import { useCallback, useState } from "react";
import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { SortableTaskCard, TaskBoardCard } from "./task-board-card";
import { StaggerItem, StaggerList } from "@/components/ui/motion";
import {
  duration,
  listItem,
  noMotion,
  noMotionContainer,
  slideInRight,
  staggerContainer,
} from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Task } from "@/types";

const columns = [
  { key: "todo" as const, label: "To Do", color: "text-muted-foreground" },
  { key: "in_progress" as const, label: "In Progress", color: "text-primary" },
  { key: "done" as const, label: "Done", color: "text-tertiary" },
];

interface TaskBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onTaskMove?: (taskId: string, newStatus: string) => void;
}

export function TaskBoard({ tasks, onTaskClick, onTaskMove }: TaskBoardProps) {
  const { prefersReduced } = useReducedMotion();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) setActiveTask(task);
  }, [tasks]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Determine target column
    const targetColumn = columns.find((c) => c.key === overId)?.key ??
      tasks.find((t) => t.id === overId)?.status;

    if (targetColumn && onTaskMove) {
      onTaskMove(taskId, targetColumn);
    }
  }, [tasks, onTaskMove]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <motion.div
        className="grid grid-cols-3 gap-4 min-h-[400px]"
        initial="hidden"
        animate="visible"
        variants={prefersReduced ? noMotionContainer : {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: { staggerChildren: 0.08 },
          },
        }}
      >
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          return (
            <motion.div
              key={col.key}
              variants={prefersReduced ? noMotion : slideInRight}
              className="bg-surface-low rounded-xl p-3 flex flex-col"
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`text-xs font-bold uppercase tracking-widest ${col.color}`}
                >
                  {col.label}
                </span>
                <span className="text-[10px] bg-surface-highest text-muted-foreground px-2 py-0.5 rounded-full">
                  {colTasks.length}
                </span>
              </div>
              <SortableContext
                id={col.key}
                items={colTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-2 flex-1">
                  {colTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      onClick={() => onTaskClick(task)}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <p className="text-xs text-muted-foreground/50 text-center py-8">
                      No tasks
                    </p>
                  )}
                </div>
              </SortableContext>
            </motion.div>
          );
        })}
      </motion.div>

      <DragOverlay>
        {activeTask && (
          <TaskBoardCard task={activeTask} onClick={() => {}} isDragOverlay />
        )}
      </DragOverlay>
    </DndContext>
  );
}
```

- [ ] **Step 2: Make task board card sortable**

Rewrite `src/components/tasks/task-board-card.tsx`:

```typescript
"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { formatDate } from "@/lib/utils";
import { duration, easing, spring } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Task } from "@/types";

const priorityBorders: Record<string, string> = {
  high: "border-l-destructive",
  medium: "border-l-amber-500",
  low: "border-l-tertiary",
};

interface TaskBoardCardProps {
  task: Task;
  onClick: () => void;
  isDragOverlay?: boolean;
}

export function TaskBoardCard(
  { task, onClick, isDragOverlay }: TaskBoardCardProps,
) {
  const { prefersReduced } = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      className={`w-full text-left bg-card rounded-lg p-3 border-l-[3px] ${
        priorityBorders[task.priority]
      } hover:bg-accent/50 transition-colors ${
        isDragOverlay
          ? "shadow-xl scale-[1.03] rotate-[2deg] cursor-grabbing"
          : ""
      }`}
      layout={!prefersReduced}
      whileHover={prefersReduced
        ? undefined
        : { y: -2, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
      transition={{ duration: duration.normal, ease: easing.smooth }}
    >
      <p className="text-sm font-medium text-foreground leading-snug">
        {task.title}
      </p>
      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground">
        {task.project && <span>{task.project.name}</span>}
        {task.project && task.due_date && <span>&middot;</span>}
        {task.due_date && <span>{formatDate(task.due_date)}</span>}
      </div>
    </motion.button>
  );
}

export function SortableTaskCard(
  { task, onClick }: Omit<TaskBoardCardProps, "isDragOverlay">,
) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskBoardCard task={task} onClick={onClick} />
    </div>
  );
}
```

- [ ] **Step 3: Update tasks-page-client.tsx to pass onTaskMove**

Read `src/components/tasks/tasks-page-client.tsx` and add the `onTaskMove` prop
to the `TaskBoard` component call. Implement it to update the task status via
Supabase:

```typescript
const handleTaskMove = useCallback(
  async (taskId: string, newStatus: string) => {
    const supabase = createClient();
    await supabase
      .from("tasks")
      .update({ status: newStatus })
      .eq("id", taskId);
    router.refresh();
  },
  [router],
);
```

Pass `onTaskMove={handleTaskMove}` to `<TaskBoard>`.

- [ ] **Step 4: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 5: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/tasks/
git commit -m "feat: add drag-and-drop task board with @dnd-kit and motion animations"
```

---

## Task 14: Timer Widget Animations

**Files:**

- Modify: `src/components/time/timer-widget.tsx`

- [ ] **Step 1: Add motion to timer widget**

In `src/components/time/timer-widget.tsx`, add Framer Motion for start/stop
transitions. Import:

```typescript
import { AnimatePresence, motion } from "framer-motion";
import { duration, easing } from "@/lib/motion";
```

Wrap the running/idle states with `AnimatePresence mode="wait"`:

```tsx
<div className="flex items-center gap-4 rounded-xl border bg-card p-4 ring-1 ring-foreground/10">
  <AnimatePresence mode="wait">
    {runningEntry
      ? (
        <motion.div
          key="running"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: duration.normal, ease: easing.smooth }}
          className="flex items-center gap-4 flex-1"
        >
          {/* running state content */}
        </motion.div>
      )
      : (
        <motion.div
          key="idle"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: duration.normal, ease: easing.smooth }}
          className="flex items-center gap-4 flex-1"
        >
          {/* idle state content */}
        </motion.div>
      )}
  </AnimatePresence>
</div>;
```

Add a pulsing green dot next to the timer when running:

```tsx
{
  runningEntry && (
    <span className="relative flex h-2 w-2">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-tertiary opacity-75" />
      <span className="relative inline-flex rounded-full h-2 w-2 bg-tertiary" />
    </span>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 3: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/time/timer-widget.tsx
git commit -m "feat: add timer widget start/stop transition animations"
```

---

## Task 15: Notification Bell & Dropdown Animations

**Files:**

- Modify: `src/components/layout/notification-dropdown.tsx`

- [ ] **Step 1: Add bell wiggle and unread badge animations**

In `src/components/layout/notification-dropdown.tsx`, add Framer Motion for the
bell wiggle when notifications change and a spring animation on the unread
badge:

```typescript
import { AnimatePresence, motion } from "framer-motion";
import { BellIcon } from "@heroicons/react/24/outline";
import { duration, easing, spring as springConfig } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
```

Add a `bellKey` state that changes when new notifications arrive (triggers
re-animation):

```typescript
const [bellKey, setBellKey] = useState(0);
const prevCountRef = useRef(unreadCount);

useEffect(() => {
  if (unreadCount > prevCountRef.current) {
    setBellKey((k) => k + 1);
  }
  prevCountRef.current = unreadCount;
}, [unreadCount]);
```

Replace the bell trigger:

```tsx
<PopoverTrigger className="relative hover:text-foreground transition-colors">
  <motion.div
    key={bellKey}
    animate={prefersReduced ? {} : {
      rotate: [0, -12, 12, -6, 6, 0],
    }}
    transition={{ duration: 0.4, ease: "easeInOut" }}
  >
    <BellIcon className="size-5" />
  </motion.div>
  <AnimatePresence>
    {unreadCount > 0 && (
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0 }}
        transition={springConfig.default}
        className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground"
      >
        {unreadCount > 9 ? "9+" : unreadCount}
      </motion.span>
    )}
  </AnimatePresence>
</PopoverTrigger>;
```

- [ ] **Step 2: Add stagger to notification items**

Wrap the notification list with a stagger container. Each notification item
becomes a `motion.button`:

```tsx
<motion.div
  className="max-h-80 overflow-y-auto"
  initial="hidden"
  animate="visible"
  variants={prefersReduced ? noMotionContainer : {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
  }}
>
  {notifications.map((n) => (
    <motion.button
      key={n.id}
      variants={prefersReduced ? noMotion : {
        hidden: { opacity: 0, x: -16 },
        visible: { opacity: 1, x: 0 },
      }}
      // ... rest of button props
    >
```

- [ ] **Step 3: Verify build**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build 2>&1 | tail -20
```

- [ ] **Step 4: Commit**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add src/components/layout/notification-dropdown.tsx
git commit -m "feat: add notification bell wiggle and dropdown stagger animations"
```

---

## Task 16: Final Build Verification & Cleanup

**Files:**

- Potentially any file with build errors

- [ ] **Step 1: Full build check**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 2: Verify no lucide-react imports remain**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
grep -r "lucide-react" src/ --include="*.ts" --include="*.tsx"
```

Expected: No matches.

- [ ] **Step 3: Verify framer-motion is used correctly (no SSR issues)**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
grep -rn "from ['\"]framer-motion" src/ --include="*.tsx" --include="*.ts" | head -30
```

Verify every file that imports `framer-motion` has `"use client"` directive at
the top.

- [ ] **Step 4: Run linter**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npm run lint
```

Fix any lint issues.

- [ ] **Step 5: Final commit if any fixes were needed**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
git add -A
git commit -m "chore: fix build and lint issues from motion/heroicons migration"
```

---

## Spec Coverage Notes

The following spec requirements are covered by using the wrapper components from
Task 3 (StaggerList, FadeIn, SlideIn, PageTransition) in each page. These are
mechanical applications of the same pattern:

**Covered by the foundation but not explicitly tasked as separate steps:**

- **Form entry stagger (spec 6.1):** Wrap form section groups with
  `<StaggerList>` and each group with `<StaggerItem>`. Apply to invoice-form,
  client-form, contract-form, expense-form, time-entry-form.
- **Validation error animations (spec 6.3):** Add `<AnimatePresence>` around
  error messages with `slideDown` variant. Apply to any form using inline
  validation.
- **Checkbox spring (spec 6.7):** Add `transition: { type: "spring" }` to the
  checkmark SVG in `checkbox.tsx`.
- **Detail page stagger (spec 4.6):** Wrap content sections in detail pages
  (`invoices/[id]`, `clients/[id]`, `contracts/[id]`, `projects/[id]`) with
  `<StaggerList>` and `<StaggerItem>`.
- **Sorting/filtering transitions (spec 4.4):** Add `<AnimatePresence>` around
  table bodies so rows fade in/out on filter changes.
- **Weekly view bar animations (spec 8.2):** Animate bar widths from 0 using
  `motion.div` with `initial={{ width: 0 }}` and
  `animate={{ width: actualWidth }}`.
- **Expense chart animations (spec 8.3):** Animate chart segments on mount using
  `motion.div` or SVG path transitions.
- **Mobile sidebar (spec 2.4):** Add Framer Motion `slideInLeft` to the mobile
  sidebar toggle with `AnimatePresence`, plus a scale-down effect on the
  content.
- **Real-time update animations (spec 9.3):** Wrap realtime-inserted list items
  with `motion.div` using `slideInLeft` + highlight flash.
- **Sonner toast alignment (spec 5.5):** Configure Sonner's `toastOptions` in
  `sonner.tsx` to match the motion config durations.

**Requires a separate plan:**

- **Pagination (spec 4.5):** Adding default 10-item pagination with configurable
  page size across all list views (invoices, clients, contracts, projects,
  expenses) requires data layer changes (query limits, offset/cursor params, API
  updates). This is a feature addition beyond the animation scope and should be
  planned separately.
