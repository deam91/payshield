import posthog from "posthog-js";

export function trackEvent(action: string, category: string, label?: string, value?: number) {
  if (typeof window === "undefined") return;
  posthog.capture(action, {
    event_category: category,
    event_label: label,
    value,
  });
}
