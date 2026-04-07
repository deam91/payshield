"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

type StaggerAs = "div" | "section" | "ul" | "ol";
type StaggerItemAs = "div" | "article" | "li" | "section";

interface StaggerGroupProps {
  children: ReactNode;
  as?: StaggerAs;
  className?: string;
  id?: string;
  staggerChildren?: number;
  delayChildren?: number;
  amount?: number;
  once?: boolean;
}

export function StaggerGroup({
  children,
  as = "div",
  className,
  id,
  staggerChildren = 0.08,
  delayChildren = 0,
  amount = 0.2,
  once = true,
}: StaggerGroupProps) {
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
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount, margin: "0px 0px -10% 0px" }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren, delayChildren },
        },
      }}
    >
      {children}
    </MotionTag>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  as?: StaggerItemAs;
  className?: string;
  y?: number;
  duration?: number;
}

export function StaggerItem({
  children,
  as = "div",
  className,
  y = 16,
  duration = 0.7,
}: StaggerItemProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }

  const MotionTag = motion[as];

  return (
    <MotionTag
      className={className}
      variants={{
        hidden: { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration, ease: [0.2, 0.7, 0.1, 1] },
        },
      }}
    >
      {children}
    </MotionTag>
  );
}
