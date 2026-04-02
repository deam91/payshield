"use client";

import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { duration } from "@/lib/motion";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchOverdueInvoices, fetchPendingTasksCount } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types";
import { ChevronUpDownIcon } from "@heroicons/react/16/solid";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { BadgeKey, NavItem } from "./nav-items";
import { bottomNavItems, mainNavItems } from "./nav-items";

interface SidebarProps {
  profile: Profile | null;
}

function NavBadge({ badgeKey, counts }: { badgeKey: BadgeKey; counts: Record<BadgeKey, number | undefined> }) {
  const count = counts[badgeKey];
  if (count === undefined) {
    return <span className="w-6 h-4 animate-pulse bg-muted rounded-full" />;
  }
  if (count === 0) return null;
  return (
    <span className="text-[10px] font-semibold bg-primary/10 text-primary rounded-full px-1.5 py-0.5 leading-none">
      {count}
    </span>
  );
}

function NavLink({
  item,
  isActive,
  prefersReduced,
  counts,
}: {
  item: NavItem;
  isActive: boolean;
  prefersReduced: boolean;
  counts: Record<BadgeKey, number | undefined>;
}) {
  const Icon = isActive ? item.activeIcon : item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        "relative flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors",
        isActive
          ? "text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-accent"
      )}
    >
      {isActive && (
        <motion.div
          layoutId={prefersReduced ? undefined : "nav-indicator"}
          className="absolute inset-0 rounded-lg bg-card shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 300, damping: 30 }
          }
        />
      )}
      <span className="relative z-10 flex items-center gap-3 flex-1">
        <motion.span
          whileHover={prefersReduced ? undefined : { scale: 1.1 }}
          transition={{ duration: duration.fast }}
        >
          <Icon className="size-4 shrink-0" />
        </motion.span>
        <span className="flex-1">{item.label}</span>
        {item.badge && (
          <NavBadge badgeKey={item.badge} counts={counts} />
        )}
      </span>
    </Link>
  );
}

export function Sidebar({ profile }: SidebarProps) {
  const pathname = usePathname();
  const { prefersReduced } = useReducedMotion();
  const supabase = createClient();

  const { data: overdueInvoices } = useQuery({
    queryKey: queryKeys.invoices.overdue(),
    queryFn: () => fetchOverdueInvoices(supabase),
  });

  const { data: pendingCount } = useQuery({
    queryKey: queryKeys.tasks.pendingCount(),
    queryFn: () => fetchPendingTasksCount(supabase),
  });

  useRealtimeInvalidation(["invoices", "tasks"]);

  const counts: Record<BadgeKey, number | undefined> = {
    "overdue-invoices": overdueInvoices?.length,
    "pending-tasks": pendingCount,
  };

  const name = profile?.display_name ?? profile?.business_name ?? "Account";
  const email = profile?.email ?? "";
  const logoUrl = profile?.logo_url ?? null;
  const initial = name.charAt(0).toUpperCase();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-background md:flex antialiased text-sm font-medium tracking-tight">
      {/* Zone 1 — Profile header */}
      <div className="px-3 py-3 border-b border-border">
        {profile ? (
          <button className="w-full flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-accent transition-colors">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={name}
                width={32}
                height={32}
                className="size-8 rounded-sm object-cover shrink-0 border border-border"
              />
            ) : (
              <div className="size-8 rounded-sm bg-muted border border-border text-foreground flex items-center justify-center text-sm font-bold shrink-0">
                {initial}
              </div>
            )}
            <div className="min-w-0 flex-1 text-left">
              <p className="text-sm font-semibold truncate text-foreground leading-tight">{name}</p>
              <p className="text-[10px] font-extrabold truncate leading-tight mt-0.5" style={{ color: '#7a7f8bff' }}>{email}</p>
            </div>
            <ChevronUpDownIcon className="size-4 text-muted-foreground shrink-0" />
          </button>
        ) : (
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="size-8 rounded-md bg-muted animate-pulse shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
              <div className="h-2.5 bg-muted rounded animate-pulse w-1/2" />
            </div>
          </div>
        )}
      </div>

      {/* Zone 2 — Main nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5">
        {mainNavItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <NavLink
              key={item.href}
              item={item}
              isActive={isActive}
              prefersReduced={prefersReduced}
              counts={counts}
            />
          );
        })}
      </nav>

      {/* Zone 3 — Bottom nav */}
      <nav className="px-3 py-3 border-t border-border space-y-0.5">
        {bottomNavItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <NavLink
              key={item.href}
              item={item}
              isActive={isActive}
              prefersReduced={prefersReduced}
              counts={counts}
            />
          );
        })}
      </nav>
    </aside>
  );
}
