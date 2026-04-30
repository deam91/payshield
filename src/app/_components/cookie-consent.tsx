"use client";

import { usePostHog } from "@posthog/next";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "payshield_consent";

type Consent = "accepted" | "rejected" | "unset";

function readStoredConsent(): Consent {
  if (typeof window === "undefined") return "unset";
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    if (v === "accepted" || v === "rejected") return v;
  } catch {
    // localStorage may throw in privacy-restricted contexts; default to unset.
  }
  return "unset";
}

function writeConsent(value: Exclude<Consent, "unset">): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // ignore
  }
}

export function CookieConsent() {
  const posthog = usePostHog();
  const [consent, setConsent] = useState<Consent>("unset");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStoredConsent();
    setConsent(stored);
    setHydrated(true);

    const handleReopen = () => setConsent("unset");
    window.addEventListener("payshield:reopen-cookie-banner", handleReopen);
    return () => {
      window.removeEventListener("payshield:reopen-cookie-banner", handleReopen);
    };
  }, []);

  // Reflect the persisted choice on the PostHog instance whenever either
  // changes. The provider is configured to opt-out by default, so this is
  // what actually flips capturing on for users who accepted on a prior visit.
  useEffect(() => {
    if (!posthog) return;
    if (consent === "accepted") {
      posthog.opt_in_capturing();
    } else if (consent === "rejected") {
      posthog.opt_out_capturing();
    }
  }, [posthog, consent]);

  const accept = useCallback(() => {
    writeConsent("accepted");
    setConsent("accepted");
  }, []);

  const reject = useCallback(() => {
    writeConsent("rejected");
    setConsent("rejected");
  }, []);

  if (!hydrated || consent !== "unset") return null;

  return <CookieBanner onAccept={accept} onReject={reject} />;
}

function CookieBanner({
  onAccept,
  onReject,
}: {
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-border/60 bg-background/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="text-sm leading-relaxed text-foreground/90">
          We use essential cookies to run PayShield. With your consent, we also
          use analytics cookies (PostHog) to understand how the site is used.
          See our{" "}
          <Link
            href="/legal/cookies"
            className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
          >
            Cookie Policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={onReject}
            className="inline-flex items-center justify-center rounded-md border border-border/70 bg-background px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-foreground transition-colors hover:bg-surface-low/40"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

export function ReopenCookieBannerLink({
  className,
  children = "Cookie preferences",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        window.dispatchEvent(new Event("payshield:reopen-cookie-banner"));
      }}
      className={className}
    >
      {children}
    </button>
  );
}
