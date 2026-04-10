"use client";

import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { duration } from "@/lib/motion";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { dismissPromotion, fetchActivePromotion, fetchOverdueInvoices, fetchPendingTasksCount } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types";
import { ChevronUpDownIcon } from "@heroicons/react/16/solid";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CommandSearch } from "./command-search";
import { FeedbackSheet } from "./feedback-sheet";
import type { BadgeKey, NavItem } from "./nav-items";
import { adminNavItem, bottomNavItems, feedbackNavItem, mainNavItems } from "./nav-items";
import { NotificationDropdown } from "./notification-dropdown";
import { PromotionCard } from "./promotion-card";
import { ThemeToggle } from "./theme-toggle";
import { UsageMeter } from "./usage-meter";
import { UserMenu } from "./user-menu";

interface SidebarProps {
  profile: Profile | null;
}

function slug(label: string) {
  return label.toLowerCase().replace(/\s+/g, "_");
}

function NavBadge({ badgeKey, counts }: { badgeKey: BadgeKey; counts: Record<BadgeKey, number | undefined> }) {
  const count = counts[badgeKey];
  if (count === undefined) {
    return <span className="h-4 w-6 animate-pulse rounded-sm bg-muted/40" />;
  }
  if (count === 0) return null;
  const isOverdue = badgeKey === "overdue-invoices";
  return (
    <span
      className={cn(
        "font-[family-name:var(--font-tech-mono)] text-[9px] font-semibold uppercase tracking-widest rounded-sm border px-1.5 py-0.5 leading-none",
        isOverdue
          ? "border-destructive/40 bg-destructive/15 text-destructive"
          : "border-primary/40 bg-primary/10 text-primary"
      )}
    >
      {count}
    </span>
  );
}

function NavLinkContent({
  item,
  index,
  isActive,
  prefersReduced,
  counts,
}: {
  item: NavItem;
  index?: string;
  isActive: boolean;
  prefersReduced: boolean;
  counts: Record<BadgeKey, number | undefined>;
}) {
  const Icon = isActive ? item.activeIcon : item.icon;
  const label = slug(item.label);

  return (
    <>
      {/* Active background */}
      {isActive && (
        <motion.div
          layoutId={prefersReduced ? undefined : "nav-indicator"}
          className="absolute inset-0 rounded-md border border-primary/30 bg-primary/10"
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 320, damping: 32 }
          }
        />
      )}
      {/* Left accent bar on active */}
      {isActive && (
        <motion.span
          layoutId={prefersReduced ? undefined : "nav-accent"}
          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-primary"
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 320, damping: 32 }
          }
        />
      )}
      {/* Hover background */}
      <span className="pointer-events-none absolute inset-0 rounded-md border border-transparent transition-colors group-hover:border-border/50 group-hover:bg-background/50" />

      <span className="relative z-10 flex flex-1 items-center gap-2.5">
        {/* Marker */}
        <span
          className={cn(
            "shrink-0 text-[13px] leading-none transition-all",
            isActive
              ? "text-primary opacity-100 translate-x-0"
              : "text-primary/50 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0"
          )}
        >
          ›
        </span>
        {/* Icon */}
        <motion.span
          whileHover={prefersReduced ? undefined : { rotate: isActive ? 0 : -4 }}
          transition={{ duration: duration.fast }}
          className={cn(
            "shrink-0",
            isActive ? "text-primary" : "text-muted-foreground/70 group-hover:text-foreground"
          )}
        >
          <Icon className="size-3.5" />
        </motion.span>
        {/* Index */}
        {index && (
          <span className={cn("shrink-0 text-[9px]", isActive ? "text-primary/70" : "text-muted-foreground/50")}>
            {index}
          </span>
        )}
        <span className="opacity-30">/</span>
        <span className="flex-1 truncate">{label}</span>
        {item.badge && <NavBadge badgeKey={item.badge} counts={counts} />}
      </span>
    </>
  );
}

const navLinkClassName = (isActive: boolean) =>
  cn(
    "group relative flex w-full items-center gap-2.5 rounded-md pl-4 pr-3 py-2 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest transition-colors",
    isActive
      ? "text-primary"
      : "text-muted-foreground hover:text-foreground"
  );

function NavLink({
  item,
  index,
  isActive,
  prefersReduced,
  counts,
}: {
  item: NavItem;
  index?: string;
  isActive: boolean;
  prefersReduced: boolean;
  counts: Record<BadgeKey, number | undefined>;
}) {
  const shared = { item, index, isActive, prefersReduced, counts };

  if (item.onClick) {
    return (
      <button
        type="button"
        onClick={item.onClick}
        className={cn(navLinkClassName(isActive), "text-left")}
      >
        <NavLinkContent {...shared} />
      </button>
    );
  }

  return (
    <Link
      href={item.href}
      className={navLinkClassName(isActive)}
    >
      <NavLinkContent {...shared} />
    </Link>
  );
}

async function fetchIsAdmin(): Promise<boolean> {
  const res = await fetch("/api/auth/me");
  if (!res.ok) return false;
  const data = await res.json();
  return data.isAdmin === true;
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

  const { data: isAdmin } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchIsAdmin,
    staleTime: 5 * 60 * 1000,
  });

  useRealtimeInvalidation(["invoices", "tasks", "promotions", "promotion_dismissals", "subscription_details", "contracts", "expenses", "projects"]);

  const queryClient = useQueryClient();

  const { data: promotion } = useQuery({
    queryKey: queryKeys.promotions.active(profile?.id ?? ""),
    queryFn: () => fetchActivePromotion(supabase, profile!.id),
    enabled: !!profile,
  });

  async function handleDismiss() {
    if (!profile || !promotion) return;
    const key = queryKeys.promotions.active(profile.id);
    queryClient.setQueryData(key, null);
    try {
      await dismissPromotion(supabase, profile.id, promotion.id);
    } catch {
      queryClient.invalidateQueries({ queryKey: key });
    }
  }

  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const counts: Record<BadgeKey, number | undefined> = {
    "overdue-invoices": overdueInvoices?.length,
    "pending-tasks": pendingCount,
  };

  const dynamicBottomNav: NavItem[] = [
    { ...feedbackNavItem, onClick: () => setFeedbackOpen(true) },
    ...(isAdmin === true ? [adminNavItem] : []),
    ...bottomNavItems,
  ];

  const name = profile?.display_name ?? profile?.business_name ?? "Account";
  const email = profile?.email ?? "";
  const logoUrl = profile?.logo_url ?? null;
  const initial = name.charAt(0).toUpperCase();

  return (
    <>
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar md:flex antialiased">
      {/* Subtle grid background overlay */}
      <div
        className="tech-grid pointer-events-none absolute inset-0 opacity-40"
        aria-hidden
      />
      <div className="relative flex h-full flex-col">
        {/* Terminal top strip */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/20 px-3 py-2.5 backdrop-blur-sm">
          <div className="flex gap-1">
            <span className="size-2 rounded-full bg-destructive/60" />
            <span className="size-2 rounded-full bg-primary/40" />
            <span className="size-2 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            ~/payshield
          </div>
          <div className="ml-auto flex items-center gap-0.5">
            <ThemeToggle />
            <NotificationDropdown userId={profile?.id ?? ""} />
          </div>
        </div>

        {/* Section label - account */}
        <div className="flex items-center justify-between px-4 pt-4 pb-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
          <span>
            <span className="text-primary/50">//</span> account
          </span>
          <span className="rounded-sm border border-border/60 bg-background/60 px-1.5 py-0.5 text-[8px] text-muted-foreground">
            v0.1.0
          </span>
        </div>

        {/* Profile card */}
        <div className="px-3 pb-3">
          {profile ? (
            <UserMenu
              profile={profile}
              trigger={(open) => (
                <div
                  className={cn(
                    "relative flex w-full items-center gap-2.5 rounded-md border px-2.5 py-2 transition-all",
                    open
                      ? "border-primary/40 bg-background/60"
                      : "border-border/50 bg-background/30 hover:border-border hover:bg-background/60"
                  )}
                >
                  {logoUrl ? (
                    <Image
                      src={logoUrl}
                      alt={name}
                      width={32}
                      height={32}
                      className="size-8 shrink-0 rounded-sm border border-border object-cover"
                    />
                  ) : (
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-muted text-sm font-bold text-foreground">
                      {initial}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate text-[12px] font-semibold leading-tight text-foreground">
                      {name}
                    </p>
                    <p className="mt-0.5 truncate font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest leading-tight text-muted-foreground/70">
                      {email}
                    </p>
                  </div>
                  <ChevronUpDownIcon className="size-4 shrink-0 text-muted-foreground" />
                </div>
              )}
            />
          ) : (
            <div className="flex items-center gap-2.5 rounded-md border border-border/40 bg-background/20 px-2.5 py-2">
              <div className="size-8 shrink-0 animate-pulse rounded-sm bg-muted/40" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-3/4 animate-pulse rounded-sm bg-muted/40" />
                <div className="h-2.5 w-1/2 animate-pulse rounded-sm bg-muted/40" />
              </div>
            </div>
          )}
        </div>

        {/* Section label - search */}
        <div className="px-4 pb-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
          <span className="text-primary/50">//</span> search
        </div>
        <div className="px-3 pb-3">
          <CommandSearch />
        </div>

        {/* Separator */}
        <div className="mx-3 border-t border-dashed border-border/50" />

        {/* Section label - main */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
          <span>
            <span className="text-primary/50">//</span> main
          </span>
          <span className="text-muted-foreground/40">nav</span>
        </div>

        {/* Main nav */}
        <nav className="flex-1 overflow-y-auto px-2 pb-2">
          <div className="space-y-0.5">
            {mainNavItems.map((item, i) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <NavLink
                  key={item.href}
                  item={item}
                  index={String(i + 1).padStart(2, "0")}
                  isActive={isActive}
                  prefersReduced={prefersReduced}
                  counts={counts}
                />
              );
            })}
          </div>
        </nav>

        {/* Promotion card or usage meter */}
        <AnimatePresence>
          {promotion && (
            <div className="px-3 pb-2">
              <PromotionCard promotion={promotion} onDismiss={handleDismiss} />
            </div>
          )}
        </AnimatePresence>
        {!promotion && (
          <div className="px-3 pb-3">
            <UsageMeter />
          </div>
        )}

        {/* Section label - system */}
        <div className="border-t border-border/60 bg-background/20 px-4 pt-2.5 pb-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60 backdrop-blur-sm">
          <span className="text-primary/50">//</span> system
        </div>

        {/* Bottom nav */}
        <nav className="bg-background/20 px-2 pb-3 backdrop-blur-sm">
          <div className="space-y-0.5">
            {dynamicBottomNav.map((item, i) => {
              const isActive = item.href !== "#" && pathname.startsWith(item.href);
              return (
                <NavLink
                  key={item.label}
                  item={item}
                  index={String(i + 1).padStart(2, "0")}
                  isActive={isActive}
                  prefersReduced={prefersReduced}
                  counts={counts}
                />
              );
            })}
          </div>
          {/* Status line */}
          <div className="mt-2 flex items-center gap-1.5 px-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-tertiary opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-tertiary" />
            </span>
            <span>session.live</span>
            <span className="ml-auto text-muted-foreground/40">
              <span className="caret inline-block h-[0.8em] w-[4px] align-middle bg-primary/60" />
            </span>
          </div>
        </nav>
      </div>
    </aside>
    <FeedbackSheet open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </>
  );
}
