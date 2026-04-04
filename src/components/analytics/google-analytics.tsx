"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";

function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const url = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : "");
    window.dataLayer?.push({
      event: "page_view",
      page_path: url,
    });
  }, [pathname, searchParams]);

  return null;
}

export function GoogleAnalytics() {
  return (
    <Suspense>
      <PageViewTracker />
    </Suspense>
  );
}

export function trackEvent(action: string, category: string, label?: string, value?: number) {
  if (typeof window === "undefined" || !window.dataLayer) return;
  window.dataLayer.push({
    event: action,
    event_category: category,
    event_label: label,
    value,
  });
}
