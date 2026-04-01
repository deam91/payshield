"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";

interface AuthorizationDetails {
  client_name?: string;
  scopes?: string[];
  redirect_to?: string;
}

interface OAuthConsentFormProps {
  authorizationId: string;
}

export function OAuthConsentForm({ authorizationId }: OAuthConsentFormProps) {
  const [details, setDetails] = useState<AuthorizationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<"approve" | "deny" | null>(null);

  useEffect(() => {
    async function fetchDetails() {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          setError("Not authenticated. Please log in and try again.");
          setLoading(false);
          return;
        }

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/oauth/authorize/details?authorization_id=${encodeURIComponent(authorizationId)}`,
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            },
          }
        );

        if (!res.ok) {
          throw new Error("Failed to fetch authorization details");
        }

        const data = await res.json();
        setDetails({
          client_name: data.client_name || data.name || "Unknown Application",
          scopes: data.scopes || data.scope?.split(" ") || [],
          redirect_to: data.redirect_to,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load authorization details"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDetails();
  }, [authorizationId]);

  async function handleConsent(consent: "approve" | "deny") {
    setSubmitting(consent);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setError("Not authenticated. Please log in and try again.");
        return;
      }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/oauth/authorize`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          },
          body: JSON.stringify({
            authorization_id: authorizationId,
            consent,
          }),
        }
      );

      if (!res.ok) {
        throw new Error(`Failed to ${consent} authorization`);
      }

      const data = await res.json();
      if (data.redirect_to) {
        window.location.href = data.redirect_to;
      } else if (details?.redirect_to) {
        window.location.href = details.redirect_to;
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to ${consent} authorization`
      );
      setSubmitting(null);
    }
  }

  if (loading) {
    return (
      <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center">
        <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">
          Loading authorization details...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-xl border bg-card p-8">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <ShieldCheckIcon className="size-6 text-primary" />
        </div>
        <h1 className="text-xl font-semibold">Authorize Application</h1>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {details?.client_name}
          </span>{" "}
          is requesting access to your PayShield account.
        </p>
      </div>

      <div className="mb-6 rounded-lg border border-dashed border-border p-4">
        <p className="mb-2 text-sm font-medium">This application will be able to:</p>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="mt-1 block size-1.5 shrink-0 rounded-full bg-primary" />
            Full access to your PayShield account
          </li>
        </ul>
      </div>

      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1"
          disabled={submitting !== null}
          onClick={() => handleConsent("deny")}
        >
          {submitting === "deny" ? "Denying..." : "Deny"}
        </Button>
        <Button
          className="flex-1 bg-primary-container text-primary-foreground hover:bg-primary-container/90"
          disabled={submitting !== null}
          onClick={() => handleConsent("approve")}
        >
          {submitting === "approve" ? "Allowing..." : "Allow"}
        </Button>
      </div>
    </div>
  );
}
