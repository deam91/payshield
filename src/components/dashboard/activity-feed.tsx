"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  PaperAirplaneIcon,
  EyeIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { staggerContainer, noMotion, noMotionContainer, duration, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Invoice } from "@/types";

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

interface ActivityItem {
  id: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  dotColor: string;
  description: string;
  highlight?: { text: string; href: string };
  time: string;
}

function deriveActivities(invoices: Invoice[]): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const inv of invoices) {
    if (inv.status === "paid" && inv.paid_date) {
      items.push({
        id: `${inv.id}-paid`,
        icon: CheckCircleIcon,
        dotColor: "bg-tertiary",
        description: `Payment received from ${inv.client?.name ?? "client"}`,
        highlight: {
          text: inv.invoice_number,
          href: `/invoices/${inv.id}`,
        },
        time: inv.paid_date,
      });
    }

    if (inv.first_viewed_at) {
      items.push({
        id: `${inv.id}-viewed`,
        icon: EyeIcon,
        dotColor: "bg-muted-foreground",
        description: `viewed Invoice`,
        highlight: {
          text: inv.invoice_number,
          href: `/invoices/${inv.id}`,
        },
        time: inv.last_viewed_at ?? inv.first_viewed_at,
      });
    }

    if (inv.status !== "draft" && inv.created_at) {
      items.push({
        id: `${inv.id}-sent`,
        icon: PaperAirplaneIcon,
        dotColor: "bg-primary",
        description: `Invoice sent to ${inv.client?.name ?? "client"}`,
        highlight: {
          text: inv.invoice_number,
          href: `/invoices/${inv.id}`,
        },
        time: inv.created_at,
      });
    }
  }

  items.sort(
    (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()
  );

  return items.slice(0, 10);
}

export function ActivityFeed({ invoices }: ActivityFeedProps) {
  const activities = deriveActivities(invoices);
  const { prefersReduced } = useReducedMotion();

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold tracking-tight">Recent Activity</h2>
      <div className="bg-card p-6 rounded-xl relative overflow-hidden">
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No recent activity. Send an invoice to get started.
          </p>
        ) : (
          <motion.div
            className="relative pl-6 space-y-8 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-highest"
            initial="hidden"
            animate="visible"
            variants={prefersReduced ? noMotionContainer : {
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: duration.stagger } },
            }}
          >
            {activities.map((item) => (
              <motion.div
                key={item.id}
                className="relative"
                variants={prefersReduced ? noMotion : {
                  hidden: { opacity: 0, x: -16 },
                  visible: { opacity: 1, x: 0, transition: { duration: duration.normal, ease: easing.smooth } },
                }}
              >
                <span
                  className={`absolute -left-[1.875rem] top-1.5 h-3 w-3 rounded-full ${item.dotColor} border-2 border-card`}
                />
                <div className="space-y-1">
                  <p className="text-sm text-foreground">
                    {item.highlight ? (
                      <>
                        {item.description.split(item.highlight.text)[0]}
                        <Link
                          href={item.highlight.href}
                          className="text-primary font-medium"
                        >
                          {item.highlight.text}
                        </Link>
                        {item.description.split(item.highlight.text)[1]}
                      </>
                    ) : (
                      item.description
                    )}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    {getRelativeTime(item.time)}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
