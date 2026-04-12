"use client";

import { trackEvent } from "@/components/analytics/track";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

export function RefTracker() {
  const searchParams = useSearchParams();
  const tracked = useRef(false);
  const ref = searchParams.get("ref");

  useEffect(() => {
    if (ref && !tracked.current) {
      tracked.current = true;
      trackEvent("landing_visit", "acquisition", ref);
    }
  }, [ref]);

  return null;
}
