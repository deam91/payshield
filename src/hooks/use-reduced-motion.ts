"use client";

import { useReducedMotion as useFramerReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { noMotion, noMotionContainer } from "@/lib/motion";

export function useReducedMotion() {
  const prefersReduced = useFramerReducedMotion();

  function resolveVariants(variants: Variants, isContainer = false): Variants {
    if (prefersReduced) {
      return isContainer ? noMotionContainer : noMotion;
    }
    return variants;
  }

  return { prefersReduced: prefersReduced ?? false, resolveVariants };
}
