"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldCheckIcon } from "@heroicons/react/24/solid";
import { cn } from "@/lib/utils";
import { duration } from "@/lib/motion";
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
          const isActive =
            item.href === "/"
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
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId={prefersReduced ? undefined : "nav-indicator"}
                  className="absolute inset-0 rounded-lg bg-card shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                  transition={prefersReduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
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
