"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { noMotion, duration, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface PageTransitionProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  transitionKey?: string;
}

export function PageTransition({
  transitionKey,
  children,
  ...props
}: PageTransitionProps) {
  const { prefersReduced } = useReducedMotion();

  const variants = prefersReduced
    ? noMotion
    : {
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: duration.slow,
            ease: easing.smooth,
          },
        },
      };

  return (
    <motion.div
      key={transitionKey}
      initial="hidden"
      animate="visible"
      variants={variants}
      {...props}
    >
      {children}
    </motion.div>
  );
}
