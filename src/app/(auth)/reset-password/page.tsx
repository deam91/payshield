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

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    trackEvent("password_reset_completed", "engagement");
    router.push("/dashboard");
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
          <h1 className="text-center text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1] tracking-[-0.03em]">
            Set a new <span className="text-primary">password</span>
            <span className="text-muted-foreground">.</span>
          </h1>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Choose something at least 8 characters long.
          </p>

          <form
            onSubmit={handleSubmit}
            className="glow-primary mt-8 overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl"
          >
            <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
              <div className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-destructive/60" />
                <span className="size-2.5 rounded-full bg-primary/40" />
                <span className="size-2.5 rounded-full bg-tertiary/60" />
              </div>
              <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                ~/payshield · auth.password.update
              </div>
            </div>

            <div className="space-y-5 p-6 sm:p-7">
              {error && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-[12px] text-destructive">
                  <span className="text-destructive/70">!</span> {error}
                </div>
              )}

              <PasswordField
                index="01"
                label="new_password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
              />
              <PasswordField
                index="02"
                label="confirm_password"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
              />

              <button
                type="submit"
                disabled={loading}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? "updating…" : "update password"}
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

function PasswordField({
  index,
  label,
  value,
  onChange,
  autoComplete,
}: {
  index: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
        <span>
          <span className="text-primary/60">{index}</span>
          <span className="mx-1.5 opacity-30">/</span>
          <span className="text-foreground">{label}</span>
        </span>
        <span className="text-destructive/80">required</span>
      </label>
      <div className="mt-2 flex items-stretch overflow-hidden rounded-md border border-border/60 bg-background/60 transition-colors hover:border-primary/40 focus-within:border-primary/60">
        <span className="flex items-center pl-3 font-[family-name:var(--font-tech-mono)] text-sm text-primary/70 select-none">
          ›
        </span>
        <input
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          required
          minLength={8}
          autoComplete={autoComplete}
          className="flex-1 bg-transparent px-2.5 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
        />
      </div>
    </div>
  );
}
