"use client";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { duration, easing, noMotion, noMotionContainer } from "@/lib/motion";
import type { Invoice } from "@/types";
import { motion } from "framer-motion";
import Link from "next/link";
import React from "react";

interface ActivityFeedProps {
  invoices: Invoice[];
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

type EventTag = "paid" | "sent" | "viewed";

interface ActivityItem {
  id: string;
  tag: EventTag;
  description: string;
  highlight?: { text: string; href: string };
  time: string;
}

const tagStyles: Record<EventTag, string> = {
  paid: "text-tertiary",
  sent: "text-primary",
  viewed: "text-muted-foreground",
};

function deriveActivities(invoices: Invoice[]): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const inv of invoices) {
    if (inv.status === "paid" && inv.paid_date) {
      items.push({
        id: `${inv.id}-paid`,
        tag: "paid",
        description: `payment received from ${inv.client?.name ?? "client"}`,
        highlight: { text: inv.invoice_number, href: `/invoices/${inv.id}` },
        time: inv.paid_date,
      });
    }

    if (inv.first_viewed_at) {
      items.push({
        id: `${inv.id}-viewed`,
        tag: "viewed",
        description: `client viewed invoice`,
        highlight: { text: inv.invoice_number, href: `/invoices/${inv.id}` },
        time: inv.last_viewed_at ?? inv.first_viewed_at,
      });
    }

    if (inv.status !== "draft" && inv.created_at) {
      items.push({
        id: `${inv.id}-sent`,
        tag: "sent",
        description: `invoice sent to ${inv.client?.name ?? "client"}`,
        highlight: { text: inv.invoice_number, href: `/invoices/${inv.id}` },
        time: inv.created_at,
      });
    }
  }

  items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  return items.slice(0, 10);
}

export function ActivityFeed({ invoices }: ActivityFeedProps) {
  const activities = deriveActivities(invoices);
  const { prefersReduced } = useReducedMotion();

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
          <span className="text-primary/60">§03</span>
          <span className="opacity-30">/</span>
          <span className="text-foreground/80">activity.log</span>
        </div>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">
          Recent <span className="text-primary">activity</span>
        </h2>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/60" />
            <span className="size-2.5 rounded-full bg-primary/40" />
            <span className="size-2.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
            $ tail -f activity.log
          </div>
          <span className="caret ml-1 inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
        </div>

        <div className="relative p-5">
          {activities.length === 0 ? (
            <p className="font-[family-name:var(--font-tech-mono)] text-[12px] text-muted-foreground">
              <span className="text-primary/60">$</span> no_activity_yet
              <span className="mt-2 block text-[10px] text-muted-foreground/60">
                // send an invoice to get started
              </span>
            </p>
          ) : (
            <motion.ul
              className="space-y-3"
              initial="hidden"
              animate="visible"
              variants={
                prefersReduced
                  ? noMotionContainer
                  : {
                      hidden: { opacity: 0 },
                      visible: {
                        opacity: 1,
                        transition: { staggerChildren: duration.stagger },
                      },
                    }
              }
            >
              {activities.map((item) => (
                <motion.li
                  key={item.id}
                  variants={
                    prefersReduced
                      ? noMotion
                      : {
                          hidden: { opacity: 0, x: -12 },
                          visible: {
                            opacity: 1,
                            x: 0,
                            transition: {
                              duration: duration.normal,
                              ease: easing.smooth,
                            },
                          },
                        }
                  }
                  className="flex items-start gap-3 font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed"
                >
                  <span className={`shrink-0 uppercase tracking-widest ${tagStyles[item.tag]}`}>
                    [{item.tag}]
                  </span>
                  <span className="flex-1 text-foreground/90">
                    {item.description}
                    {item.highlight && (
                      <>
                        {" "}
                        <Link
                          href={item.highlight.href}
                          className="text-primary transition-colors hover:underline"
                        >
                          {item.highlight.text}
                        </Link>
                      </>
                    )}
                  </span>
                  <span className="shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground/60">
                    {getRelativeTime(item.time)}
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </div>
    </div>
  );
}
