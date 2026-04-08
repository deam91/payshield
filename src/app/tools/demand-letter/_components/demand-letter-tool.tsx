"use client";

import { trackEvent } from "@/components/analytics/track";
import { DEMAND_LETTER_TEMPLATES } from "@/lib/demand-letters/templates";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

const TEMPLATE_KEYS = Object.keys(DEMAND_LETTER_TEMPLATES);

interface FormState {
  templateKey: string;
  freelancer_name: string;
  freelancer_business: string;
  client_name: string;
  client_company: string;
  invoice_number: string;
  amount: string;
  currency: "EUR" | "USD" | "GBP";
  days_overdue: string;
  service_description: string;
}

const INITIAL_FORM: FormState = {
  templateKey: "standard",
  freelancer_name: "",
  freelancer_business: "",
  client_name: "",
  client_company: "",
  invoice_number: "",
  amount: "",
  currency: "EUR",
  days_overdue: "",
  service_description: "",
};

export function DemandLetterTool() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [view, setView] = useState<"form" | "result">("form");
  const [letterHtml, setLetterHtml] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (generating) return;

    const amountNum = Number(form.amount);
    const daysNum = Number(form.days_overdue);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast.error("Enter a valid invoice amount.");
      return;
    }
    if (!Number.isFinite(daysNum) || daysNum < 0) {
      toast.error("Enter a valid number of days overdue.");
      return;
    }
    if (
      !form.freelancer_name.trim() ||
      !form.client_name.trim() ||
      !form.invoice_number.trim() ||
      !form.service_description.trim()
    ) {
      toast.error("Fill in the required fields.");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/tools/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: amountNum,
          days_overdue: daysNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to generate letter.");
        return;
      }
      setLetterHtml(data.html);
      setView("result");
      trackEvent("demand_letter_generated", "tools", form.templateKey);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownloadPdf() {
    if (downloading || !letterHtml) return;
    setDownloading(true);
    try {
      const res = await fetch("/api/tools/demand-letter/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: letterHtml }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Failed to generate PDF.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "demand-letter.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      trackEvent("demand_letter_pdf_downloaded", "tools", form.templateKey);
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  function handleStartOver() {
    setView("form");
    setLetterHtml("");
  }

  return (
    <main className="scanline relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
      <div
        className="tech-grid tech-grid-mask pointer-events-none absolute inset-0"
        aria-hidden
      />
      <div className="relative mx-auto max-w-5xl px-6 pt-16 pb-20 sm:pt-24">
        {view === "form" ? (
          <FormView
            form={form}
            update={update}
            onSubmit={handleGenerate}
            generating={generating}
          />
        ) : (
          <ResultView
            letterHtml={letterHtml}
            onDownload={handleDownloadPdf}
            onStartOver={handleStartOver}
            downloading={downloading}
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
  generating: boolean;
}

function FormView({ form, update, onSubmit, generating }: FormViewProps) {
  return (
    <div>
      {/* Section label */}
      <div className="fade-up mx-auto flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
        §01 - demand_letter.ts · live
      </div>

      {/* Headline */}
      <h1
        className="fade-up mx-auto mt-7 max-w-3xl text-center text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
        style={{ animationDelay: "120ms" }}
      >
        Free demand letter <br />
        <span className="text-primary">generator</span>
        <span className="text-muted-foreground">.</span>
      </h1>

      <p
        className="fade-up mx-auto mt-6 max-w-xl text-center text-base text-muted-foreground sm:text-lg"
        style={{ animationDelay: "240ms" }}
      >
        Got an unpaid invoice? Generate a professional demand letter in 60
        seconds. Five tones, downloadable PDF, no signup. Server-rendered &
        XSS-safe.
      </p>

      <p
        className="fade-up mx-auto mt-4 max-w-xl text-center font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground"
        style={{ animationDelay: "300ms" }}
      >
        Built by the <a href="/about" className="text-foreground underline underline-offset-4 hover:text-primary">PayShield team</a> - freelancers tired of chasing late invoices · Last reviewed April 2026
      </p>

      {/* The form - terminal window */}
      <form
        onSubmit={onSubmit}
        className="fade-up glow-primary relative mt-12 overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl"
        style={{ animationDelay: "360ms" }}
      >
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/60" />
            <span className="size-2.5 rounded-full bg-primary/40" />
            <span className="size-2.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
            ~/payshield/tools/demand-letter · new
          </div>
          <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            input
          </div>
        </div>

        <div className="space-y-7 p-6 sm:p-8">
          {/* Template selector */}
          <div>
            <CodeLabel index="01" required>
              tone
            </CodeLabel>
            <select
              id="templateKey"
              value={form.templateKey}
              onChange={(e) => update("templateKey", e.target.value)}
              className="mt-2 w-full appearance-none rounded-md border border-border/60 bg-background/60 px-3 py-3 font-[family-name:var(--font-tech-mono)] text-sm text-foreground transition-colors hover:border-primary/40 focus:border-primary/60 focus:outline-none"
            >
              {TEMPLATE_KEYS.map((key) => {
                const t = DEMAND_LETTER_TEMPLATES[key];
                return (
                  <option key={key} value={key}>
                    {t.name} - {t.description}
                  </option>
                );
              })}
            </select>
          </div>

          <FieldGrid>
            <Field index="02" label="freelancer_name" required>
              <TermInput
                value={form.freelancer_name}
                onChange={(v) => update("freelancer_name", v)}
                placeholder="Jane Doe"
                required
              />
            </Field>
            <Field index="03" label="freelancer_business">
              <TermInput
                value={form.freelancer_business}
                onChange={(v) => update("freelancer_business", v)}
                placeholder="Doe Design Studio"
              />
            </Field>
          </FieldGrid>

          <FieldGrid>
            <Field index="04" label="client_name" required>
              <TermInput
                value={form.client_name}
                onChange={(v) => update("client_name", v)}
                placeholder="John Smith"
                required
              />
            </Field>
            <Field index="05" label="client_company">
              <TermInput
                value={form.client_company}
                onChange={(v) => update("client_company", v)}
                placeholder="Acme Corp"
              />
            </Field>
          </FieldGrid>

          <FieldGrid>
            <Field index="06" label="invoice_number" required>
              <TermInput
                value={form.invoice_number}
                onChange={(v) => update("invoice_number", v)}
                placeholder="INV-0042"
                required
              />
            </Field>
            <Field index="07" label="days_overdue" required>
              <TermInput
                type="number"
                min="0"
                value={form.days_overdue}
                onChange={(v) => update("days_overdue", v)}
                placeholder="30"
                required
              />
            </Field>
          </FieldGrid>

          <FieldGrid>
            <Field index="08" label="amount" required>
              <TermInput
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(v) => update("amount", v)}
                placeholder="2400"
                required
              />
            </Field>
            <Field index="09" label="currency">
              <select
                value={form.currency}
                onChange={(e) =>
                  update("currency", e.target.value as FormState["currency"])
                }
                className="w-full appearance-none rounded-md border border-border/60 bg-background/60 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground transition-colors hover:border-primary/40 focus:border-primary/60 focus:outline-none"
              >
                <option value="EUR">EUR · €</option>
                <option value="USD">USD · $</option>
                <option value="GBP">GBP · £</option>
              </select>
            </Field>
          </FieldGrid>

          <Field index="10" label="service_description" required>
            <textarea
              value={form.service_description}
              onChange={(e) => update("service_description", e.target.value)}
              placeholder="e.g. Brand identity design and logo package"
              rows={3}
              maxLength={500}
              required
              className="w-full rounded-md border border-border/60 bg-background/60 px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 transition-colors hover:border-primary/40 focus:border-primary/60 focus:outline-none"
            />
          </Field>

          {/* Submit row */}
          <div className="flex flex-col items-center gap-4 border-t border-dashed border-border/60 pt-7 sm:flex-row sm:justify-between">
            <div className="font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
              <span className="text-primary/70">$</span> demand_letter.compile
              <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
            </div>
            <button
              type="submit"
              disabled={generating}
              className="group inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:opacity-50"
            >
              {generating ? "compiling…" : "compile letter"}
              <span
                aria-hidden
                className="transition-transform group-hover:translate-x-0.5"
              >
                →
              </span>
            </button>
          </div>
        </div>
      </form>

      <p className="mt-6 text-center font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
        // we don&apos;t store anything you type. generated server-side &
        discarded.
      </p>
    </div>
  );
}

interface ResultViewProps {
  letterHtml: string;
  onDownload: () => void;
  onStartOver: () => void;
  downloading: boolean;
}

function ResultView({
  letterHtml,
  onDownload,
  onStartOver,
  downloading,
}: ResultViewProps) {
  return (
    <div className="space-y-10">
      <div className="text-center">
        <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-tertiary">
          <span className="inline-block h-px w-8 bg-tertiary/60" />
          §02 - output · ready
          <span className="inline-block h-px w-8 bg-tertiary/60" />
        </div>
        <h1 className="text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Your demand letter is{" "}
          <span className="text-tertiary">compiled</span>.
        </h1>
        <p className="mt-4 font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
          // download the PDF or copy the text. always review before sending.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          onClick={onDownload}
          disabled={downloading}
          className="group inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:opacity-50"
        >
          {downloading ? "preparing pdf…" : "download .pdf"}
          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-0.5"
          >
            ↓
          </span>
        </button>
        <button
          onClick={onStartOver}
          className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
        >
          ← start over
        </button>
      </div>

      {/*
        Sandboxed iframe with srcDoc isolates the rendered letter from the
        parent document. The API also escapes user input before template
        substitution, so scripts cannot reach this iframe - and even if they
        did, sandbox="" blocks script execution and same-origin access.
      */}
      <div className="glow-primary overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl">
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/60" />
            <span className="size-2.5 rounded-full bg-primary/40" />
            <span className="size-2.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
            ~/output/demand-letter.html
          </div>
          <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-tertiary">
            sandboxed
          </div>
        </div>
        <iframe
          title="Demand letter preview"
          srcDoc={letterHtml}
          sandbox=""
          className="h-[720px] w-full border-0 bg-white"
        />
      </div>

      <WaitlistCta />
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
        body: JSON.stringify({ email: email.trim(), source: "demand_letter" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Try again.");
        return;
      }
      trackEvent("waitlist_signup", "tools", "demand_letter");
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
      <div
        className="pointer-events-none absolute inset-0 opacity-60 mesh"
        aria-hidden
      />
      <div className="relative">
        <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
          <span className="inline-block h-px w-8 bg-primary/60" />
          §03 - the catch
        </div>
        <h2 className="text-2xl font-semibold leading-[1.1] tracking-tight sm:text-3xl">
          This is letter <span className="text-primary">#4 of 5</span>.
          <br />
          PayShield fires the other 4{" "}
          <span className="text-primary">automatically</span>.
        </h2>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Friendly nudge → first reminder → second reminder → demand letter →
          final notice. We watch your invoices and send each one on the right
          day, so you never have to remember (or feel awkward).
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
              <span
                aria-hidden
                className="transition-transform group-hover:translate-x-0.5"
              >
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
  required?: boolean;
  type?: string;
  min?: string;
  step?: string;
}

function TermInput({
  value,
  onChange,
  placeholder,
  required,
  type = "text",
  min,
  step,
}: TermInputProps) {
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
        required={required}
        className="flex-1 bg-transparent px-2.5 py-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
      />
    </div>
  );
}
