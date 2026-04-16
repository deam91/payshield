"use client";

import { trackEvent } from "@/components/analytics/track";
import { createClient } from "@/lib/supabase/client";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [emailExists, setEmailExists] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleOAuth(provider: "google" | "github") {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEmailExists(false);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
        setEmailExists(true);
      }
      setError(error.message);
      setLoading(false);
      return;
    }

    trackEvent("sign_up", "engagement");
    router.push("/onboarding");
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
        .scanline::before {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            to bottom,
            rgba(255, 255, 255, 0.012) 0px,
            rgba(255, 255, 255, 0.012) 1px,
            transparent 1px,
            transparent 3px
          );
          pointer-events: none;
        }
        .glow-primary {
          box-shadow: 0 0 80px -10px rgba(184, 195, 255, 0.25);
        }
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .caret { animation: blink 1.1s step-end infinite; }
        @keyframes fade-up {
          0% { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fade-up 0.9s cubic-bezier(0.2, 0.7, 0.1, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .fade-up { animation: none !important; }
          .caret { animation: none !important; }
        }
      `}</style>

      {/* Top bar */}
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
              auth.signup
            </span>
          </Link>
          <Link
            href="/"
            className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
          >
            ← back to home
          </Link>
        </div>
      </header>

      {/* Body */}
      <main className="scanline relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
        <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
        <div
          className="tech-grid tech-grid-mask pointer-events-none absolute inset-0"
          aria-hidden
        />

        <div className="relative w-full max-w-md">
          {/* Section label */}
          <div className="fade-up mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
            </span>
            //00 - account.create
          </div>

          <h1
            className="fade-up text-center text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1] tracking-[-0.03em]"
            style={{ animationDelay: "120ms" }}
          >
            Set up your <br />
            <span className="text-primary">workspace</span>
            <span className="text-muted-foreground">.</span>
          </h1>
          <p
            className="fade-up mt-4 text-center text-sm text-muted-foreground"
            style={{ animationDelay: "200ms" }}
          >
            One platform. Zero fees. 60 seconds to first invoice.
          </p>

          {/* Terminal form */}
          <form
            onSubmit={handleSignup}
            className="fade-up glow-primary mt-8 overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl"
            style={{ animationDelay: "320ms" }}
          >
            {/* Window chrome */}
            <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
              <div className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-destructive/60" />
                <span className="size-2.5 rounded-full bg-primary/40" />
                <span className="size-2.5 rounded-full bg-tertiary/60" />
              </div>
              <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                ~/payshield · account.init
              </div>
              <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                new
              </div>
            </div>

            <div className="space-y-5 p-6 sm:p-7">
              {error && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-[12px] text-destructive">
                  <span className="text-destructive/70">!</span> {error}
                  {emailExists && (
                    <div className="mt-1.5">
                      <Link
                        href="/login"
                        className="text-primary underline underline-offset-2 hover:no-underline"
                      >
                        → log in instead
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* OAuth first - higher converting path */}
              <div className="space-y-2">
                <OAuthButton onClick={() => handleOAuth("google")} primary>
                  continue with google
                </OAuthButton>
                <OAuthButton onClick={() => handleOAuth("github")}>
                  continue with github
                </OAuthButton>
              </div>

              {/* Divider */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-dashed border-border/60" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-surface-low/80 px-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    // or with email
                  </span>
                </div>
              </div>

              <Field index="01" label="email" required>
                <TermInput
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder="you@studio.com"
                  required
                  autoComplete="email"
                />
              </Field>

              <Field index="02" label="password" required>
                <TermInput
                  type="password"
                  value={password}
                  onChange={setPassword}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  minLength={8}
                />
              </Field>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:opacity-50"
                >
                  {loading ? "creating workspace…" : "start free — no card required"}
                  <span
                    aria-hidden
                    className="transition-transform group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </button>
                <p className="mt-3 text-center font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                  // next: 60-second workspace setup. no email verification.
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 border-t border-dashed border-border/60 pt-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="text-primary/60">$</span>
                <span>workspace.init</span>
                <span className="text-foreground">-</span>
                <span className="text-tertiary">no card required</span>
                <span className="caret inline-block h-[1em] w-[6px] align-text-bottom bg-primary" />
              </div>
            </div>
          </form>

          {/* Footer line */}
          <p
            className="fade-up mt-6 text-center font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground"
            style={{ animationDelay: "440ms" }}
          >
            // already have one?{" "}
            <Link
              href="/login"
              className="text-primary transition-colors hover:underline"
            >
              sign in →
            </Link>
          </p>

          <figure
            className="fade-up mt-8 hidden rounded-lg border border-border/40 bg-surface-low/40 p-4 sm:block"
            style={{ animationDelay: "520ms" }}
          >
            <blockquote className="text-[13px] leading-relaxed text-muted-foreground">
              &ldquo;My biggest client paid 47 days late and acted like it was
              normal. I ran the numbers — they owed me €310 in statutory
              interest alone. I had no idea.&rdquo;
            </blockquote>
            <figcaption className="mt-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // ana — brand strategist, lisbon
            </figcaption>
          </figure>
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

function Field({
  index,
  label,
  required,
  hint,
  children,
}: {
  index: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
        <span>
          <span className="text-primary/60">{index}</span>
          <span className="mx-1.5 opacity-30">/</span>
          <span className="text-foreground">{label}</span>
        </span>
        {hint ? (
          <span className="text-muted-foreground/60">// {hint}</span>
        ) : required ? (
          <span className="text-destructive/80">required</span>
        ) : null}
      </label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function OAuthButton({
  onClick,
  children,
  primary,
}: {
  onClick: () => void;
  children: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? "group inline-flex w-full items-center justify-center gap-2 rounded-md border border-primary/60 bg-primary/10 px-3 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground transition-all hover:border-primary hover:bg-primary/15"
          : "group inline-flex w-full items-center justify-center gap-2 rounded-md border border-border/60 bg-background/60 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
      }
    >
      <span className="text-primary/60">$</span>
      {children}
    </button>
  );
}

function TermInput({
  value,
  onChange,
  placeholder,
  required,
  type = "text",
  autoComplete,
  minLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  minLength?: number;
}) {
  return (
    <div className="flex items-stretch overflow-hidden rounded-md border border-border/60 bg-background/60 transition-colors hover:border-primary/40 focus-within:border-primary/60">
      <span className="flex items-center pl-3 font-[family-name:var(--font-tech-mono)] text-sm text-primary/70 select-none">
        ›
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        minLength={minLength}
        className="flex-1 bg-transparent px-2.5 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
      />
    </div>
  );
}
