"use client";

import { trackEvent } from "@/components/analytics/track";
import posthog from "posthog-js";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export function RefTracker() {
  const searchParams = useSearchParams();
  const tracked = useRef(false);
  const ref = searchParams.get("ref");

  useEffect(() => {
    if (tracked.current) return;

    const utmParams: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const val = searchParams.get(key);
      if (val) utmParams[key] = val;
    }

    const hasUtm = Object.keys(utmParams).length > 0;

    if (!ref && !hasUtm) return;

    tracked.current = true;

    if (ref) {
      trackEvent("landing_visit", "acquisition", ref);
    }

    if (hasUtm) {
      posthog.capture("utm_landing", {
        event_category: "acquisition",
        ...utmParams,
      });
      posthog.setPersonPropertiesForFlags(utmParams);
    }
  }, [ref, searchParams]);

  return null;
}
