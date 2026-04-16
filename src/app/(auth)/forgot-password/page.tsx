"use client";

import { trackEvent } from "@/components/analytics/track";
import { createClient } from "@/lib/supabase/client";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/api/auth/callback?next=/reset-password`,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    trackEvent("password_reset_requested", "engagement");
    setSent(true);
    setLoading(false);
  }

  return (
    <div
      className={`dark ${techMono.variable} relative flex min-h-screen flex-col bg-background text-foreground antialiased`}
    >
      <style>{`
        .tech-grid {
          background-image:
            linear-gradient(to right, rgba(184, 195, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(184, 195, 255, 0.055) 1px, transparent 1px);
          background-size: 56px 56px;
        }
        .tech-grid-mask {
          -webkit-mask-image: radial-gradient(ellipse 90% 70% at 50% 40%, black 30%, transparent 80%);
                  mask-image: radial-gradient(ellipse 90% 70% at 50% 40%, black 30%, transparent 80%);
        }
        .mesh {
          background:
            radial-gradient(ellipse 60% 40% at 20% 0%, rgba(184, 195, 255, 0.16), transparent 60%),
            radial-gradient(ellipse 70% 50% at 85% 10%, rgba(109, 113, 232, 0.18), transparent 65%),
            radial-gradient(ellipse 80% 60% at 50% 100%, rgba(184, 195, 255, 0.08), transparent 70%);
        }
        .glow-primary {
          box-shadow: 0 0 80px -10px rgba(184, 195, 255, 0.25);
        }
        @keyframes fade-up {
          0% { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fade-up 0.9s cubic-bezier(0.2, 0.7, 0.1, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .fade-up { animation: none !important; }
        }
      `}</style>

      <header className="relative z-10 border-b border-border/50 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="size-6 rounded-[5px]"
              aria-hidden
            />
            <span className="font-semibold tracking-tight">PayShield</span>
            <span className="hidden rounded-sm border border-border/60 bg-background/80 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground sm:inline">
              auth.recover
            </span>
          </Link>
          <Link
            href="/login"
            className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
          >
            ← back to sign in
          </Link>
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
        <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
        <div
          className="tech-grid tech-grid-mask pointer-events-none absolute inset-0"
          aria-hidden
        />

        <div className="relative w-full max-w-md">
          <div className="fade-up mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
            //02 - session.recover
          </div>

          <h1
            className="fade-up text-center text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1] tracking-[-0.03em]"
            style={{ animationDelay: "120ms" }}
          >
            Reset your <span className="text-primary">password</span>
            <span className="text-muted-foreground">.</span>
          </h1>
          <p
            className="fade-up mt-4 text-center text-sm text-muted-foreground"
            style={{ animationDelay: "200ms" }}
          >
            {sent
              ? "Check your inbox. The link expires in 1 hour."
              : "We'll email you a link to set a new password."}
          </p>

          {!sent ? (
            <form
              onSubmit={handleSubmit}
              className="fade-up glow-primary mt-8 overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl"
              style={{ animationDelay: "320ms" }}
            >
              <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
                <div className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-destructive/60" />
                  <span className="size-2.5 rounded-full bg-primary/40" />
                  <span className="size-2.5 rounded-full bg-tertiary/60" />
                </div>
                <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                  ~/payshield · auth.recover
                </div>
              </div>

              <div className="space-y-5 p-6 sm:p-7">
                {error && (
                  <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-[12px] text-destructive">
                    <span className="text-destructive/70">!</span> {error}
                  </div>
                )}

                <div>
                  <label className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span>
                      <span className="text-primary/60">01</span>
                      <span className="mx-1.5 opacity-30">/</span>
                      <span className="text-foreground">email</span>
                    </span>
                    <span className="text-destructive/80">required</span>
                  </label>
                  <div className="mt-2 flex items-stretch overflow-hidden rounded-md border border-border/60 bg-background/60 transition-colors hover:border-primary/40 focus-within:border-primary/60">
                    <span className="flex items-center pl-3 font-[family-name:var(--font-tech-mono)] text-sm text-primary/70 select-none">
                      ›
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@studio.com"
                      required
                      autoComplete="email"
                      className="flex-1 bg-transparent px-2.5 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:opacity-50"
                >
                  {loading ? "sending…" : "send reset link"}
                  <span
                    aria-hidden
                    className="transition-transform group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div
              className="fade-up glow-primary mt-8 overflow-hidden rounded-xl border border-primary/40 bg-surface-low/80 p-6 backdrop-blur-xl sm:p-7"
              style={{ animationDelay: "320ms" }}
            >
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/70">
                // sent · check_your_inbox
              </p>
              <p className="mt-3 text-sm text-foreground">
                If an account exists for <strong>{email}</strong>, we&rsquo;ve
                sent a password reset link. Open it from the device you want to
                sign in on.
              </p>
              <p className="mt-3 text-[12px] text-muted-foreground">
                Didn&rsquo;t get it? Check spam, or{" "}
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-primary underline underline-offset-2 hover:no-underline"
                >
                  try again
                </button>
                .
              </p>
            </div>
          )}

          <p
            className="fade-up mt-6 text-center font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground"
            style={{ animationDelay: "440ms" }}
          >
            // remembered it?{" "}
            <Link
              href="/login"
              className="text-primary transition-colors hover:underline"
            >
              sign in →
            </Link>
          </p>
        </div>
      </main>

      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
          <span>// payshield · v0.1.0-beta</span>
          <span className="opacity-60">built for the independent</span>
        </div>
      </footer>
    </div>
  );
}
