"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { BellIcon } from "@heroicons/react/24/outline";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { spring as springConfig, noMotion, noMotionContainer, duration, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  resource_type: string | null;
  resource_id: string | null;
  read: boolean;
  created_at: string;
}

function getResourceHref(type: string | null, id: string | null): string | null {
  if (!type || !id) return null;
  const map: Record<string, string> = {
    invoice: `/invoices/${id}`,
    contract: `/contracts/${id}`,
  };
  return map[type] ?? null;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function NotificationDropdown({ userId }: { userId: string }) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const { prefersReduced } = useReducedMotion();
  const [bellKey, setBellKey] = useState(0);
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/notifications");
        if (res.ok && !cancelled) {
          const data = await res.json();
          setNotifications(data);
        }
      } catch {
        // Silent fail for notifications
      }
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  // Supabase realtime subscription
  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev].slice(0, 20));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (unreadCount > prevCountRef.current) {
      setBellKey((k) => k + 1);
    }
    prevCountRef.current = unreadCount;
  }, [unreadCount]);

  async function markAllRead() {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Silent fail
    }
  }

  function handleClick(n: Notification) {
    const href = getResourceHref(n.resource_type, n.resource_id);
    if (href) {
      setOpen(false);
      router.push(href);
    }
    // Mark individual as read
    if (!n.read) {
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [n.id] }),
      }).then(() => {
        setNotifications((prev) =>
          prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
        );
      });
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl"
      >
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/40 px-3 py-2">
          <div className="flex gap-1">
            <span className="size-1.5 rounded-full bg-destructive/60" />
            <span className="size-1.5 rounded-full bg-primary/40" />
            <span className="size-1.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            ~/payshield/notifications
          </div>
          {unreadCount > 0 && (
            <span className="ml-auto rounded-sm border border-primary/40 bg-primary/10 px-1.5 py-[1px] font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-primary">
              [{unreadCount}] new
            </span>
          )}
        </div>

        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-border/60 bg-background/20 px-3 py-2">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // notification_feed
          </p>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              $ mark_all_read
            </button>
          )}
        </div>

        <motion.div
          className="max-h-80 overflow-y-auto"
          initial="hidden"
          animate="visible"
          variants={prefersReduced ? noMotionContainer : {
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
          }}
        >
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
              // no_notifications_yet
            </p>
          ) : (
            notifications.map((n) => (
              <motion.button
                key={n.id}
                variants={prefersReduced ? noMotion : {
                  hidden: { opacity: 0, x: -16 },
                  visible: { opacity: 1, x: 0, transition: { duration: duration.normal, ease: easing.smooth } },
                }}
                onClick={() => handleClick(n)}
                className={`w-full border-b border-border/40 px-4 py-3 text-left transition-colors last:border-0 hover:bg-background/40 ${
                  !n.read ? "bg-primary/5" : ""
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    aria-hidden
                    className={`mt-0.5 shrink-0 font-[family-name:var(--font-tech-mono)] text-[11px] leading-none ${
                      !n.read ? "text-primary" : "text-muted-foreground/40"
                    }`}
                  >
                    ›
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-tight text-foreground">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
                    <p className="mt-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/50">
                      // {timeAgo(n.created_at)}
                    </p>
                  </div>
                </div>
              </motion.button>
            ))
          )}
        </motion.div>
      </PopoverContent>
    </Popover>
  );
}
