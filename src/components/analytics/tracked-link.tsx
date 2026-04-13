"use client";

import { trackEvent } from "@/components/analytics/track";
import Link from "next/link";
import type { ComponentProps } from "react";

interface TrackedLinkProps extends ComponentProps<typeof Link> {
  eventName: string;
  eventCategory: string;
  eventLabel?: string;
}

export function TrackedLink({
  eventName,
  eventCategory,
  eventLabel,
  onClick,
  ...props
}: TrackedLinkProps) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        trackEvent(eventName, eventCategory, eventLabel);
        onClick?.(e);
      }}
    />
  );
}
