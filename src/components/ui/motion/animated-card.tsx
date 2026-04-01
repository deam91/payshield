"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { spring as springConfig, duration, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface AnimatedCardProps extends HTMLMotionProps<"div"> {}

export function AnimatedCard({ children, ...props }: AnimatedCardProps) {
  const { prefersReduced } = useReducedMotion();

  return (
    <motion.div
      whileHover={
        prefersReduced
          ? undefined
          : {
              y: -2,
              boxShadow:
                "0 4px 12px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)",
              transition: {
                duration: duration.normal,
                ease: easing.smooth,
              },
            }
      }
      whileTap={
        prefersReduced
          ? undefined
          : { scale: 0.98, transition: springConfig.default }
      }
      {...props}
    >
      {children}
    </motion.div>
  );
}
