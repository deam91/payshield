"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import {
  listItem,
  noMotionContainer,
  noMotion,
  duration,
} from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface StaggerListProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  stagger?: number;
  delay?: number;
}

export function StaggerList({
  stagger = duration.stagger,
  delay = 0,
  children,
  ...props
}: StaggerListProps) {
  const { prefersReduced } = useReducedMotion();

  const containerVariants = prefersReduced
    ? noMotionContainer
    : {
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: stagger,
            delayChildren: delay,
          },
        },
      };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  ...props
}: Omit<HTMLMotionProps<"div">, "variants">) {
  const { prefersReduced } = useReducedMotion();
  return (
    <motion.div variants={prefersReduced ? noMotion : listItem} {...props}>
      {children}
    </motion.div>
  );
}
