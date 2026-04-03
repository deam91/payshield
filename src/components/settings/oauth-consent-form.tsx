"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";

interface OAuthConsentFormProps {
  authorizationId: string;
}

export function OAuthConsentForm({ authorizationId }: OAuthConsentFormProps) {
  const [submitting, setSubmitting] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleConsent(consent: "approve" | "deny") {
    setSubmitting(consent);
    setError(null);

    // Redirect to the callback endpoint with the consent decision
    const callbackUrl = new URL("/api/oauth/callback", window.location.origin);
    callbackUrl.searchParams.set("authorization_id", authorizationId);
    callbackUrl.searchParams.set("consent", consent);

    window.location.href = callbackUrl.toString();
  }

  return (
    <div className="w-full max-w-md rounded-xl border bg-card p-8">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <ShieldCheckIcon className="size-6 text-primary" />
        </div>
        <h1 className="text-xl font-semibold">Authorize Application</h1>
        <p className="text-sm text-muted-foreground">
          An AI assistant is requesting access to your PayShield account.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-3">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="mb-6 rounded-lg border border-dashed border-border p-4">
        <p className="mb-2 text-sm font-medium">This application will be able to:</p>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="mt-1 block size-1.5 shrink-0 rounded-full bg-primary" />
            View and manage your clients, invoices, and contracts
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 block size-1.5 shrink-0 rounded-full bg-primary" />
            Track time, tasks, and expenses
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 block size-1.5 shrink-0 rounded-full bg-primary" />
            Generate reports and export data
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
          className="flex-1 bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          disabled={submitting !== null}
          onClick={() => handleConsent("approve")}
        >
          {submitting === "approve" ? "Allowing..." : "Allow"}
        </Button>
      </div>
    </div>
  );
}
