"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

type RevealAs = "div" | "section" | "article" | "li" | "ul" | "h2" | "h3" | "p" | "span";

interface RevealProps {
  children: ReactNode;
  as?: RevealAs;
  delay?: number;
  y?: number;
  duration?: number;
  className?: string;
  id?: string;
  once?: boolean;
  amount?: number;
}

export function Reveal({
  children,
  as = "div",
  delay = 0,
  y = 16,
  duration = 0.7,
  className,
  id,
  once = true,
  amount = 0.25,
}: RevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    const Tag = as;
    return (
      <Tag className={className} id={id}>
        {children}
      </Tag>
    );
  }

  const MotionTag = motion[as];

  return (
    <MotionTag
      id={id}
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount, margin: "0px 0px -10% 0px" }}
      transition={{ duration, delay, ease: [0.2, 0.7, 0.1, 1] }}
    >
      {children}
    </MotionTag>
  );
}
