"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { noMotion, duration, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface FadeInProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  delay?: number;
  duration?: number;
}

export function FadeIn({
  delay = 0,
  duration: customDuration,
  children,
  ...props
}: FadeInProps) {
  const { prefersReduced } = useReducedMotion();

  const variants = prefersReduced
    ? noMotion
    : {
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            duration: customDuration ?? duration.normal,
            ease: easing.smooth,
            delay,
          },
        },
      };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      {...props}
    >
      {children}
    </motion.div>
  );
}
