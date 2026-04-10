"use client";

import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";

interface DisclaimerBannerProps {
  title: string;
  /** localStorage key used to persist dismissal. If omitted, banner is not dismissable. */
  dismissKey?: string;
  children: React.ReactNode;
}

export function DisclaimerBanner({ title, dismissKey, children }: DisclaimerBannerProps) {
  const [dismissed, setDismissed] = useState(!!dismissKey);
  useEffect(() => {
    if (dismissKey) {
      setDismissed(localStorage.getItem(dismissKey) === "1");
    }
  }, [dismissKey]);

  if (dismissed) return null;

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <div className="flex items-center gap-2 font-medium mb-2">
        <ExclamationTriangleIcon className="h-4 w-4" />
        <span className="flex-1">{title}</span>
        {dismissKey && (
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(dismissKey, "1");
              setDismissed(true);
            }}
            className="shrink-0 rounded-sm border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-800 transition-colors hover:bg-amber-200 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-300 dark:hover:bg-amber-800"
          >
            dismiss
          </button>
        )}
      </div>
      <div className="text-xs leading-relaxed">{children}</div>
    </div>
  );
}
