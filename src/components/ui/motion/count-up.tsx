"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface CountUpProps {
  from?: number;
  to: number;
  duration?: number;
  format?: (value: number) => string;
  className?: string;
}

export function CountUp({
  from = 0,
  to,
  duration: animDuration = 0.5,
  format = (v) => String(Math.round(v)),
  className,
}: CountUpProps) {
  const { prefersReduced } = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? to : from);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(to);
      return;
    }

    const startTime = performance.now();
    const delta = to - from;
    const durationMs = animDuration * 1000;

    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + delta * eased);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [from, to, animDuration, prefersReduced]);

  return <span className={className}>{format(display)}</span>;
}
