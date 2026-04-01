"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { noMotion, duration as dur, easing } from "@/lib/motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

type Direction = "up" | "down" | "left" | "right";

const offsets: Record<Direction, { x?: number; y?: number }> = {
  up: { y: 12 },
  down: { y: -12 },
  left: { x: -16 },
  right: { x: 16 },
};

interface SlideInProps extends Omit<HTMLMotionProps<"div">, "variants"> {
  from?: Direction;
  delay?: number;
  distance?: number;
}

export function SlideIn({
  from = "up",
  delay = 0,
  distance,
  children,
  ...props
}: SlideInProps) {
  const { prefersReduced } = useReducedMotion();

  const offset = offsets[from];
  const hidden = {
    opacity: 0,
    ...(offset.x !== undefined
      ? { x: distance ?? offset.x }
      : { y: distance ?? offset.y }),
  };

  const variants = prefersReduced
    ? noMotion
    : {
        hidden,
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: {
            duration: dur.normal,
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
