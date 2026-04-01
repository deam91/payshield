import type { Transition, Variants } from "framer-motion";

// --- Easing ---
export const easing = {
  smooth: [0.25, 0.1, 0.25, 1.0] as const,
  smoothOut: [0, 0, 0.25, 1.0] as const,
  smoothIn: [0.25, 0, 1.0, 1.0] as const,
};

export const spring = {
  default: { type: "spring" as const, stiffness: 300, damping: 30 },
  gentle: { type: "spring" as const, stiffness: 200, damping: 25 },
  snappy: { type: "spring" as const, stiffness: 400, damping: 35 },
};

// --- Durations ---
export const duration = {
  fast: 0.15,
  normal: 0.25,
  slow: 0.4,
  stagger: 0.06,
};

// --- Transitions ---
export const transition: Record<string, Transition> = {
  smooth: { duration: duration.normal, ease: easing.smooth },
  smoothIn: { duration: duration.normal, ease: easing.smoothIn },
  smoothOut: { duration: duration.normal, ease: easing.smoothOut },
  fast: { duration: duration.fast, ease: easing.smooth },
  slow: { duration: duration.slow, ease: easing.smooth },
  spring: spring.default,
};

// --- Variants ---
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.smooth },
};

export const fadeOut: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 0, transition: transition.smoothOut },
};

export const slideUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: transition.smooth },
};

export const slideDown: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: { opacity: 1, y: 0, transition: transition.smooth },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 16 },
  visible: { opacity: 1, x: 0, transition: transition.smooth },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -16 },
  visible: { opacity: 1, x: 0, transition: transition.smooth },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: transition.smooth },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: duration.stagger,
      delayChildren: 0,
    },
  },
};

export const listItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.normal, ease: easing.smooth },
  },
};

// --- Reduced motion helpers ---
export const noMotion: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0 } },
};

export const noMotionContainer: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0, staggerChildren: 0 } },
};
