"use client";

import { useState } from "react";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";

interface OAuthConsentFormProps {
  authorizationId: string;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

export function OAuthConsentForm({ authorizationId }: OAuthConsentFormProps) {
  const [submitting, setSubmitting] = useState<"approve" | "deny" | null>(null);

  function handleConsent(consent: "approve" | "deny") {
    setSubmitting(consent);

    // Redirect to the callback endpoint with the consent decision
    const callbackUrl = new URL("/api/oauth/callback", window.location.origin);
    callbackUrl.searchParams.set("authorization_id", authorizationId);
    callbackUrl.searchParams.set("consent", consent);

    window.location.href = callbackUrl.toString();
  }

  return (
    <TerminalCard className="w-full max-w-md">
      <WindowChrome
        title="~/payshield/oauth/consent"
        tag="mcp"
        tagTone="primary"
      />
      <div className="space-y-5 p-6">
        <div className="space-y-2">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // ai_client_requests_access
          </p>
          <h1 className="font-[family-name:var(--font-tech-mono)] text-[14px] uppercase tracking-widest text-foreground">
            $ authorize_application
          </h1>
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] tracking-wide text-muted-foreground">
            an ai assistant is requesting access to your payshield account.
          </p>
        </div>

        <div className="rounded-md border border-dashed border-border/60 bg-background/20 p-4 space-y-2">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80">
            // requested_scopes
          </p>
          <ul className="font-[family-name:var(--font-tech-mono)] text-[10px] tracking-wide text-muted-foreground/80 space-y-1">
            <li>[scope] view_and_manage_clients_invoices_contracts</li>
            <li>[scope] track_time_tasks_expenses</li>
            <li>[scope] generate_reports_and_export_data</li>
          </ul>
        </div>

        <div className="flex gap-2 border-t border-dashed border-border/50 pt-4">
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => handleConsent("deny")}
            className={`${ghostBtnClass} flex-1`}
          >
            $ {submitting === "deny" ? "denying..." : "deny"}
          </button>
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => handleConsent("approve")}
            className={`${primaryBtnClass} flex-1`}
          >
            $ {submitting === "approve" ? "allowing..." : "allow"}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>
      </div>
    </TerminalCard>
  );
}
