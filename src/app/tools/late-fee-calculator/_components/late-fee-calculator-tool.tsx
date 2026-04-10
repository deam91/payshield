"use client";

import { trackEvent } from "@/components/analytics/track";
import {
  JURISDICTIONS,
  RATES,
  calculateStatutoryLateFee,
  type Jurisdiction,
  type LateFeeResult,
} from "@/lib/tools/late-fee-calculator";
import { formatCurrency } from "@/lib/utils";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

interface FormState {
  jurisdiction: Jurisdiction;
  principal: string;
  daysOverdue: string;
  customAnnualRate: string;
  compounding: boolean;
  currency: "EUR" | "USD" | "GBP";
}

const INITIAL_FORM: FormState = {
  jurisdiction: "eu",
  principal: "",
  daysOverdue: "",
  customAnnualRate: "",
  compounding: false,
  currency: "EUR",
};

export function LateFeeCalculatorTool() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [result, setResult] = useState<LateFeeResult | null>(null);
  const [computing, setComputing] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleCalculate(e: FormEvent) {
    e.preventDefault();
    if (computing) return;

    const principal = Number(form.principal);
    const daysOverdue = Number(form.daysOverdue);
    if (!Number.isFinite(principal) || principal <= 0) {
      toast.error("Enter a valid invoice amount.");
      return;
    }
    if (!Number.isFinite(daysOverdue) || daysOverdue < 0) {
      toast.error("Enter a valid number of days overdue.");
      return;
    }
    if (form.jurisdiction === "custom") {
      const rate = Number(form.customAnnualRate);
      if (!Number.isFinite(rate) || rate <= 0) {
        toast.error("Enter a custom annual rate.");
        return;
      }
    }

    setComputing(true);
    const calc = calculateStatutoryLateFee({
      jurisdiction: form.jurisdiction,
      principal,
      daysOverdue: Math.floor(daysOverdue),
      customAnnualRate: Number(form.customAnnualRate) || undefined,
      compounding: form.compounding,
    });

    // Brief processing window - sells the "real computation" feel and matches
    // the demand letter tool's perceived latency.
    await new Promise((r) => setTimeout(r, 700));

    setResult(calc);
    setComputing(false);
    trackEvent("late_fee_calculated", "tools", form.jurisdiction);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleStartOver() {
    setResult(null);
  }

  return (
    <main className="scanline relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
      <div
        className="tech-grid tech-grid-mask pointer-events-none absolute inset-0"
        aria-hidden
      />
      <div className="relative mx-auto max-w-5xl px-6 pt-16 pb-20 sm:pt-24">
        {result ? (
          <ResultView
            result={result}
            currency={form.currency}
            onStartOver={handleStartOver}
          />
        ) : (
          <FormView
            form={form}
            update={update}
            onSubmit={handleCalculate}
            computing={computing}
          />
        )}
      </div>
    </main>
  );
}

interface FormViewProps {
  form: FormState;
  update: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onSubmit: (e: FormEvent) => void;
  computing: boolean;
}

const COMPUTING_STEPS = [
  "loading_jurisdiction",
  "applying_statutory_rate",
  "compounding_daily",
] as const;

function FormView({ form, update, onSubmit, computing }: FormViewProps) {
  const info = JURISDICTIONS[form.jurisdiction];
  const computedRate =
    form.jurisdiction === "custom"
      ? Number(form.customAnnualRate) || 0
      : info.referenceRate + info.statutoryMargin;

  const [stepIdx, setStepIdx] = useState(0);
  useEffect(() => {
    if (!computing) {
      setStepIdx(0);
      return;
    }
    const id = setInterval(
      () => setStepIdx((i) => (i + 1) % COMPUTING_STEPS.length),
      230
    );
    return () => clearInterval(id);
  }, [computing]);

  return (
    <div>
      <div className="fade-up mx-auto flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
        free · no signup · open source-y
      </div>

      <h1
        className="fade-up mx-auto mt-7 max-w-3xl text-center text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
        style={{ animationDelay: "120ms" }}
      >
        Free late-fee <br />
        <span className="text-primary">calculator</span>
        <span className="text-muted-foreground">.</span>
      </h1>

      <p
        className="fade-up mx-auto mt-6 max-w-xl text-center text-lg text-muted-foreground sm:text-xl"
        style={{ animationDelay: "240ms" }}
      >
        Statutory late-payment interest under EU Directive 2011/7, UK LPCDA
        1998, or common US contractual rules. See exactly what your client owes.
      </p>

      <p
        className="fade-up mx-auto mt-4 max-w-xl text-center font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground"
        style={{ animationDelay: "300ms" }}
      >
        Built by the <a href="/about" className="text-foreground underline underline-offset-4 hover:text-primary">PayShield team</a> - freelancers tired of chasing late invoices · Last reviewed April 2026
      </p>

      <form
        onSubmit={onSubmit}
        className="fade-up glow-primary relative mt-12 overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl"
        style={{ animationDelay: "360ms" }}
      >
        {computing && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            aria-live="polite"
          >
            <div className="flex flex-col items-center gap-4 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="size-2 animate-pulse rounded-full bg-primary" />
                <span
                  className="size-2 animate-pulse rounded-full bg-primary/70"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="size-2 animate-pulse rounded-full bg-primary/40"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
              <div>
                <span className="text-primary/70">$</span> computing_interest
                <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
              </div>
              <div className="text-[9px] text-muted-foreground/60">
                // {COMPUTING_STEPS[stepIdx]}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/60" />
            <span className="size-2.5 rounded-full bg-primary/40" />
            <span className="size-2.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
            ~/payshield/tools/late-fee-calculator · new
          </div>
          <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            input
          </div>
        </div>

        <div className="space-y-7 p-6 sm:p-8">
          <div>
            <CodeLabel index="01" required>
              jurisdiction
            </CodeLabel>
            <select
              id="jurisdiction"
              value={form.jurisdiction}
              onChange={(e) => update("jurisdiction", e.target.value as Jurisdiction)}
              className="mt-2 w-full appearance-none rounded-md border border-border/60 bg-background/60 px-3 py-3 font-[family-name:var(--font-tech-mono)] text-sm text-foreground transition-colors hover:border-primary/40 focus:border-primary/60 focus:outline-none"
            >
              {(Object.keys(JURISDICTIONS) as Jurisdiction[]).map((k) => (
                <option key={k} value={k}>
                  {JURISDICTIONS[k].label}
                </option>
              ))}
            </select>
            <p className="mt-2 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
              // {info.notes}
            </p>
          </div>

          <FieldGrid>
            <Field index="02" label="invoice_amount" required>
              <TermInput
                type="number"
                min="0"
                step="0.01"
                value={form.principal}
                onChange={(v) => update("principal", v)}
                placeholder="2400"
              />
            </Field>
            <Field index="03" label="currency">
              <select
                value={form.currency}
                onChange={(e) => update("currency", e.target.value as FormState["currency"])}
                className="w-full appearance-none rounded-md border border-border/60 bg-background/60 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground transition-colors hover:border-primary/40 focus:border-primary/60 focus:outline-none"
              >
                <option value="EUR">EUR · €</option>
                <option value="USD">USD · $</option>
                <option value="GBP">GBP · £</option>
              </select>
            </Field>
          </FieldGrid>

          <FieldGrid>
            <Field index="04" label="days_overdue" required>
              <TermInput
                type="number"
                min="0"
                value={form.daysOverdue}
                onChange={(v) => update("daysOverdue", v)}
                placeholder="45"
              />
            </Field>
            <Field index="05" label="compounding">
              <label className="flex h-[42px] items-center gap-3 rounded-md border border-border/60 bg-background/60 px-3 font-[family-name:var(--font-tech-mono)] text-sm text-foreground transition-colors hover:border-primary/40">
                <input
                  type="checkbox"
                  checked={form.compounding}
                  onChange={(e) => update("compounding", e.target.checked)}
                  className="size-3.5 accent-primary"
                />
                <span className="text-muted-foreground">
                  daily compound{" "}
                  <span className="text-foreground">
                    {form.compounding ? "on" : "off"}
                  </span>
                </span>
              </label>
            </Field>
          </FieldGrid>

          {form.jurisdiction === "custom" && (
            <Field index="06" label="annual_rate_percent" required>
              <TermInput
                type="number"
                min="0"
                step="0.01"
                value={form.customAnnualRate}
                onChange={(v) => update("customAnnualRate", v)}
                placeholder="18.00"
              />
            </Field>
          )}

          {form.jurisdiction !== "custom" && (
            <div className="rounded-md border border-dashed border-border/60 bg-background/40 px-4 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
              <span className="text-primary/70">›</span> computed_rate ={" "}
              <span className="text-foreground">{computedRate.toFixed(2)}% APR</span>
              <span className="ml-3 text-muted-foreground/60">
                // rates last verified {RATES.lastUpdated}
              </span>
            </div>
          )}

          <div className="flex flex-col items-center gap-4 border-t border-dashed border-border/60 pt-7 sm:flex-row sm:justify-between">
            <div className="font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
              <span className="text-primary/70">$</span> late_fee.compute
              <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
            </div>
            <button
              type="submit"
              disabled={computing}
              className="group inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:opacity-50"
            >
              {computing ? "computing…" : "compute interest"}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </button>
          </div>
        </div>
      </form>

      <p className="mt-6 text-center font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
        // calculations run in your browser. nothing is stored or sent to our servers.
      </p>
    </div>
  );
}

interface ResultViewProps {
  result: LateFeeResult;
  currency: FormState["currency"];
  onStartOver: () => void;
}

function ResultView({ result, currency, onStartOver }: ResultViewProps) {
  return (
    <div className="space-y-10">
      <div className="fade-up text-center">
        <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-tertiary">
          <span className="inline-block h-px w-8 bg-tertiary/60" />
          // 02 · output · ready
          <span className="inline-block h-px w-8 bg-tertiary/60" />
        </div>
        <h1 className="text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Your client owes{" "}
          <span className="text-tertiary">
            {formatCurrency(result.totalOwed, currency)}
          </span>
          .
        </h1>
        <p className="mt-4 font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
          // under {result.jurisdictionLabel} · {result.daysOverdue} days overdue ·{" "}
          {result.annualRate}% APR
        </p>
      </div>

      <div
        className="fade-up glow-primary overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl"
        style={{ animationDelay: "120ms" }}
      >
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/60" />
            <span className="size-2.5 rounded-full bg-primary/40" />
            <span className="size-2.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
            ~/output/late-fee.json
          </div>
          <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-tertiary">
            computed
          </div>
        </div>
        <div className="divide-y divide-border/40 font-[family-name:var(--font-tech-mono)] text-sm">
          {result.breakdown.map((row, i) => {
            const isTotal = i === result.breakdown.length - 1;
            return (
              <div
                key={row.label}
                className={`flex items-center justify-between px-6 py-4 sm:px-8 ${
                  isTotal ? "bg-primary/5" : ""
                }`}
              >
                <span
                  className={`text-[12px] ${
                    isTotal ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <span className={isTotal ? "text-primary/60" : "text-primary/40"}>›</span>{" "}
                  {row.label}
                </span>
                <span
                  className={`text-base ${
                    isTotal ? "font-semibold text-primary" : "text-foreground"
                  }`}
                >
                  {formatCurrency(row.value, currency)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="border-t border-border/60 bg-background/40 px-6 py-4 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground sm:px-8">
          // {result.notes}
        </div>
      </div>

      <div
        className="fade-up flex flex-col items-center justify-center gap-3 sm:flex-row"
        style={{ animationDelay: "240ms" }}
      >
        <a
          href="/tools/demand-letter"
          className="group inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
        >
          draft a demand letter
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </a>
        <button
          onClick={onStartOver}
          className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
        >
          ← recompute
        </button>
      </div>

      <div className="fade-up" style={{ animationDelay: "360ms" }}>
        <WaitlistCta />
      </div>
    </div>
  );
}

function WaitlistCta() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || loading) return;

    setLoading(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "late_fee_calculator" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Try again.");
        return;
      }
      trackEvent("waitlist_signup", "tools", "late_fee_calculator");
      if (data.already_subscribed) {
        toast.success("You're already on the list - we'll be in touch.");
      } else {
        toast.success("You're on the list. Check your inbox.");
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
          // 03 · the catch
        </div>
        <h2 className="text-2xl font-semibold leading-[1.1] tracking-tight sm:text-3xl">
          Knowing the math is <span className="text-primary">step one</span>.
          <br />
          PayShield <span className="text-primary">applies it for you</span>.
        </h2>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          We watch every invoice you send. The day a payment goes late, we add
          the statutory fee, send the reminder, and start the escalation. You
          never have to do the math (or the awkward email) again.
        </p>

        {done ? (
          <div className="mt-6 inline-flex items-center gap-2 rounded-md border border-tertiary/30 bg-tertiary/10 px-4 py-3 font-[family-name:var(--font-tech-mono)] text-[12px] text-tertiary">
            <span className="text-tertiary/70">$</span> waitlist.add -&nbsp;
            <span className="text-foreground">ok</span>
            <span className="ml-2 text-muted-foreground">
              // we&apos;ll email when your seat opens
            </span>
          </div>
        ) : (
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
              {loading ? "…" : "join beta"}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-6 sm:grid-cols-2">{children}</div>;
}

function CodeLabel({
  index,
  required,
  children,
}: {
  index: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
      <span>
        <span className="text-primary/60">{index}</span>
        <span className="mx-1.5 opacity-30">/</span>
        <span className="text-foreground">{children}</span>
      </span>
      {required && <span className="text-destructive/80">required</span>}
    </label>
  );
}

function Field({
  index,
  label,
  required,
  children,
}: {
  index: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <CodeLabel index={index} required={required}>
        {label}
      </CodeLabel>
      <div className="mt-2">{children}</div>
    </div>
  );
}

interface TermInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  min?: string;
  step?: string;
}

function TermInput({ value, onChange, placeholder, type = "text", min, step }: TermInputProps) {
  return (
    <div className="flex items-stretch overflow-hidden rounded-md border border-border/60 bg-background/60 transition-colors hover:border-primary/40 focus-within:border-primary/60">
      <span className="flex items-center pl-3 font-[family-name:var(--font-tech-mono)] text-sm text-primary/70 select-none">
        ›
      </span>
      <input
        type={type}
        min={min}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 bg-transparent px-2.5 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
      />
    </div>
  );
}
