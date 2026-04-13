"use client";

import { useEffect } from "react";
import { usePostHog } from "@posthog/next";
import { createClient } from "@/lib/supabase/client";

export function PostHogIdentify() {
  const posthog = usePostHog();

  useEffect(() => {
    if (!posthog) return;

    if (process.env.NODE_ENV !== "production") {
      posthog.opt_out_capturing();
      return;
    }

    const supabase = createClient();

    // Identify on mount (covers page reload)
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        posthog.identify(user.id, {
          email: user.email,
          name: user.user_metadata?.full_name,
        });
      }
    });

    // Listen for auth state changes (covers login/logout)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        posthog.identify(session.user.id, {
          email: session.user.email,
          name: session.user.user_metadata?.full_name,
        });
      } else if (event === "SIGNED_OUT") {
        posthog.reset();
      }
    });

    return () => subscription.unsubscribe();
  }, [posthog]);

  return null;
}
