"use client";

import { trackEvent } from "@/components/analytics/track";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

interface ToolEmailCaptureProps {
  /** Tags both the lead row (DB) and the analytics event. */
  source: string;
  /** Eyebrow code-comment line shown above the headline. */
  eyebrow: string;
  /** Primary headline (sans, semibold). */
  headline: React.ReactNode;
  /** Sub copy under the headline. */
  body: React.ReactNode;
  /** Button label when idle. */
  buttonLabel?: string;
  /** Parallel signup CTA target. */
  signupHref?: string;
}

/**
 * Result-contextual email capture used at the bottom of free tools (calculator,
 * demand letter). Fires both:
 *   - waitlist_signup (legacy event name kept for analytics continuity)
 *   - email_captured  (new naming used by the free-tool nurture sequence)
 * so PostHog dashboards built against either name keep working.
 */
export function ToolEmailCapture({
  source,
  eyebrow,
  headline,
  body,
  buttonLabel = "Email me the playbook",
  signupHref = "/login?intent=signup",
}: ToolEmailCaptureProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || loading) return;

    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Try again.");
        return;
      }
      trackEvent("waitlist_signup", "tools", source);
      trackEvent("email_captured", "tools", source);
      if (data.already_subscribed) {
        toast.success("You're already on the list — check your inbox.");
      } else {
        toast.success("Sent. Check your inbox for the playbook.");
      }
      setDone(true);
      setEmail("");
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/60 bg-background/60 p-7 sm:p-10">
      <div className="pointer-events-none absolute inset-0 opacity-60 mesh" aria-hidden />
      <div className="relative">
        <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
          <span className="inline-block h-px w-8 bg-primary/60" />
          {eyebrow}
        </div>
        <h2 className="text-2xl font-semibold leading-[1.1] tracking-tight sm:text-3xl">
          {headline}
        </h2>
        <p className="mt-4 max-w-2xl text-muted-foreground">{body}</p>

        {done ? (
          <div className="mt-6 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-md border border-tertiary/30 bg-tertiary/10 px-4 py-3 font-[family-name:var(--font-tech-mono)] text-[12px] text-tertiary">
              <span className="text-tertiary/70">$</span> playbook.sent -&nbsp;
              <span className="text-foreground">ok</span>
              <span className="ml-2 text-muted-foreground">
                // check your inbox
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Want to skip ahead and run the chase on every invoice?{" "}
              <Link
                href={signupHref}
                className="text-primary underline underline-offset-2 hover:no-underline"
              >
                Start free →
              </Link>
            </p>
          </div>
        ) : (
          <>
            <form
              onSubmit={handleSubmit}
              className="mt-6 flex max-w-md flex-col gap-2 sm:flex-row"
            >
              <div className="flex flex-1 items-stretch overflow-hidden rounded-md border border-border bg-background/60 backdrop-blur-sm transition-colors focus-within:border-primary/60">
                <span className="flex items-center pl-3.5 font-[family-name:var(--font-tech-mono)] text-sm text-primary/80 select-none">
                  $
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  disabled={loading}
                  aria-label="Email address"
                  className="flex-1 bg-transparent px-2.5 py-3 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none disabled:opacity-50"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="group inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_24px_-6px] hover:shadow-primary disabled:opacity-40"
              >
                {loading ? "…" : buttonLabel}
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">
              Or skip the playbook and{" "}
              <Link
                href={signupHref}
                className="text-primary underline underline-offset-2 hover:no-underline"
              >
                start free →
              </Link>{" "}
              · no card required
            </p>
          </>
        )}
      </div>
    </div>
  );
}
