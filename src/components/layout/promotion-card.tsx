"use client";

import type { Promotion } from "@/types";
import { easing, duration } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import Link from "next/link";
import { XMarkIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/16/solid";

interface PromotionCardProps {
  promotion: Promotion;
  onDismiss: () => void;
}

const labelStyles: Record<Promotion["label_color"], string> = {
  green: "bg-green-400/10 text-green-400 border-green-400/25",
  blue: "bg-blue-400/10 text-blue-400 border-blue-400/25",
  purple: "bg-purple-400/10 text-purple-400 border-purple-400/25",
};

export function PromotionCard({ promotion, onDismiss }: PromotionCardProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={
        prefersReduced
          ? { opacity: 0 }
          : { opacity: 0, y: -8, scale: 0.96 }
      }
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: duration.fast, ease: easing.smoothIn }
      }
      className="relative"
      style={{ height: 148 }}
    >
      {/* Decorative back card 2 (furthest) */}
      <div
        className="absolute inset-x-2.5 top-4 rounded-2xl border border-white/5 bg-accent"
        style={{ height: 124, transform: "scale(0.86)", transformOrigin: "top center" }}
      />

      {/* Decorative back card 1 (middle) */}
      <div
        className="absolute inset-x-1 top-2 rounded-2xl border border-white/[0.07] bg-accent/80"
        style={{ height: 126, transform: "scale(0.93)", transformOrigin: "top center" }}
      />

      {/* Front card */}
      <div className="absolute inset-0 flex flex-col gap-2 rounded-2xl border border-white/10 bg-sidebar-accent p-3.5 shadow-lg shadow-black/30">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide",
              labelStyles[promotion.label_color]
            )}
          >
            {promotion.label}
          </span>
          <button
            onClick={onDismiss}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Dismiss promotion"
          >
            <XMarkIcon className="size-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-1 min-h-0">
          <p className="text-sm font-semibold leading-snug text-foreground">
            {promotion.title}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
            {promotion.description}
          </p>
        </div>

        {/* CTA */}
        <Link
          href={promotion.cta_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border bg-background/60 px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-background"
        >
          {promotion.cta_text}
          <ArrowTopRightOnSquareIcon className="size-3" />
        </Link>
      </div>
    </motion.div>
  );
}
