"use client";

import type { Promotion } from "@/types";
import { easing, duration } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import Link from "next/link";

interface PromotionCardProps {
  promotion: Promotion;
  onDismiss: () => void;
}

const labelStyles: Record<Promotion["label_color"], string> = {
  green: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  blue: "border-primary/40 bg-primary/10 text-primary",
  purple: "border-purple-400/40 bg-purple-400/10 text-purple-400",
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
    >
      {/* Decorative back card 2 (furthest) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-2.5 top-4 h-[80%] rounded-xl border border-border/40 bg-background/30"
        style={{ transform: "scale(0.86)", transformOrigin: "top center" }}
      />

      {/* Decorative back card 1 (middle) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-1 top-2 h-[88%] rounded-xl border border-border/50 bg-background/40"
        style={{ transform: "scale(0.93)", transformOrigin: "top center" }}
      />

      {/* Front card — terminal chrome */}
      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-surface-low/90 backdrop-blur-xl shadow-lg shadow-black/30">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/40 px-3 py-2">
          <div className="flex gap-1">
            <span className="size-1.5 rounded-full bg-destructive/60" />
            <span className="size-1.5 rounded-full bg-primary/40" />
            <span className="size-1.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-1 truncate font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            ~/payshield/news
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss promotion"
            className="ml-auto font-[family-name:var(--font-tech-mono)] text-[10px] leading-none text-muted-foreground/60 transition-colors hover:text-foreground"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-2 p-3">
          <span
            className={cn(
              "inline-flex w-fit rounded-sm border px-1.5 py-[1px] font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest",
              labelStyles[promotion.label_color]
            )}
          >
            [{promotion.label}]
          </span>

          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest leading-snug text-foreground/90">
            {promotion.title}
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[9px] leading-relaxed tracking-wide text-muted-foreground line-clamp-2">
            // {promotion.description}
          </p>

          <Link
            href={promotion.cta_url}
            target="_blank"
            rel="noopener noreferrer"
            className="group/cta mt-1 inline-flex w-fit items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] font-semibold uppercase tracking-widest text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
          >
            $ {promotion.cta_text}
            <span aria-hidden className="transition-transform group-hover/cta:translate-x-0.5">
              ↗
            </span>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
