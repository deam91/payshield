"use client";

import { trackEvent } from "@/components/analytics/track";
import {
    TerminalCard,
    TerminalFieldWrap,
    terminalSelectTriggerClass,
    WindowChrome,
} from "@/components/shared/terminal";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";

const STEPS = [
  { code: "01", label: "profile", estSeconds: 30 },
  { code: "02", label: "service", estSeconds: 15 },
  { code: "03", label: "client", estSeconds: 30 },
  { code: "04", label: "ready", estSeconds: 5 },
] as const;

type Step = 1 | 2 | 3 | 4;

const SERVICE_TYPES = [
  "Software Development",
  "Design",
  "Copywriting",
  "Consulting",
  "Marketing",
  "Photography",
  "Video Production",
  "Translation",
  "Legal Services",
  "Accounting",
  "Other",
];

const primaryBtnClass =
  "group glow-primary inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-background/40 px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60";

// Sans-serif input override for human-readable form fields (names, emails).
// Inherits the terminal field chrome (border, marker) but renders typed text
// in Inter at a comfortable size — mono is awkward for proper nouns.
const humanInputClass =
  "h-10 rounded-md border-border/60 bg-background/40 pl-6 pr-2.5 font-[family-name:var(--font-sans)] text-sm normal-case text-foreground placeholder:text-muted-foreground/50 focus-visible:border-primary/50 focus-visible:ring-primary/20";

// Field label with a mono accent prefix and a human-readable sans label.
// Use this inside onboarding instead of NumberedFieldLabel from terminal atoms,
// which renders the entire label as monospace uppercase.
function HumanLabel({
  index,
  label,
  htmlFor,
  hint,
}: {
  index: string;
  label: string;
  htmlFor?: string;
  hint?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-baseline justify-between gap-2"
    >
      <span className="flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/60">
          {index}
          <span className="ml-1.5 opacity-30">/</span>
        </span>
        <span className="text-sm font-medium text-foreground">{label}</span>
      </span>
      {hint && (
        <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
          {hint}
        </span>
      )}
    </label>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [timezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone
  );
  const [serviceType, setServiceType] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  const supabase = createClient();

  async function getUser() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in to continue.");
      setLoading(false);
      return null;
    }
    return user;
  }

  // Step 1: profile (also stamps implicit TOS acceptance from signup).
  async function handleStep1(opts?: { skip?: boolean }) {
    setError(null);
    setLoading(true);
    const user = await getUser();
    if (!user) return;

    const updates: Record<string, unknown> = {
      tos_accepted_at: new Date().toISOString(),
    };
    if (!opts?.skip) {
      if (businessName) updates.business_name = businessName;
      if (displayName) updates.display_name = displayName;
    }

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", user.id);

    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    trackEvent("onboarding_step_completed", "engagement", "profile");
    setStep(2);
  }

  // Step 2: service type.
  async function handleStep2(opts?: { skip?: boolean }) {
    setError(null);
    setLoading(true);
    const user = await getUser();
    if (!user) return;

    if (!opts?.skip && serviceType) {
      await supabase
        .from("profiles")
        .update({ primary_service: serviceType })
        .eq("id", user.id);
    }

    setLoading(false);
    trackEvent("onboarding_step_completed", "engagement", "service");
    setStep(3);
  }

  // Step 3: first client.
  async function handleStep3(opts?: { skip?: boolean }) {
    setError(null);
    setLoading(true);
    const user = await getUser();
    if (!user) return;

    if (!opts?.skip && clientName.trim()) {
      await supabase.from("clients").insert({
        user_id: user.id,
        name: clientName.trim(),
        email: clientEmail.trim() || null,
      });
    }

    setLoading(false);
    trackEvent("onboarding_step_completed", "engagement", "client");
    setStep(4);
  }

  function handleFinish() {
    trackEvent("onboarding_complete", "engagement");
    router.push("/invoices/new");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-lg space-y-6">
        {/* Step indicator + time estimate */}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest">
            {STEPS.map((s, i) => {
              const stepNum = (i + 1) as Step;
              const isActive = step === stepNum;
              const isDone = step > stepNum;
              return (
                <div key={s.code} className="flex items-center gap-1.5">
                  {i > 0 && (
                    <span
                      className={cn(
                        "h-px w-4",
                        isDone ? "bg-primary" : "bg-border/60"
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      "rounded-sm border px-1.5 py-0.5",
                      isActive &&
                        "border-primary/60 bg-primary/10 text-primary",
                      isDone && !isActive &&
                        "border-tertiary/40 bg-tertiary/10 text-tertiary",
                      !isActive && !isDone &&
                        "border-border/60 bg-background/40 text-muted-foreground/60"
                    )}
                  >
                    [{s.code}]
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Step {step} of {STEPS.length} · about{" "}
            {STEPS.slice(step - 1).reduce((sum, s) => sum + s.estSeconds, 0)}s
            left
          </p>
        </div>

        {/* Step 1: Profile */}
        {step === 1 && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/onboarding/profile"
              tag="profile"
              tagTone="primary"
            />
            <div className="space-y-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // tell_us_about_yourself
                </p>
                <h1 className="text-xl font-semibold tracking-tight text-foreground">
                  Your profile
                </h1>
              </div>
              {error && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <HumanLabel index="01" label="Your name" htmlFor="displayName" />
                <TerminalFieldWrap>
                  <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Jane Doe"
                    className={humanInputClass}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="space-y-2">
                <HumanLabel
                  index="02"
                  label="Business name"
                  htmlFor="businessName"
                  hint="// appears on invoices"
                />
                <TerminalFieldWrap>
                  <Input
                    id="businessName"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Acme Freelancing"
                    className={humanInputClass}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="space-y-2">
                <HumanLabel
                  index="03"
                  label="Timezone"
                  htmlFor="timezone"
                  hint="// auto-detected"
                />
                <TerminalFieldWrap>
                  <Input
                    id="timezone"
                    value={timezone}
                    disabled
                    className={cn(humanInputClass, "text-muted-foreground/60")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleStep1({ skip: true })}
                  className={cn(ghostBtnClass, "flex-1")}
                >
                  $ skip
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleStep1()}
                  className={cn(primaryBtnClass, "flex-1")}
                >
                  $ {loading ? "saving..." : "continue"}
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </button>
              </div>
            </div>
          </TerminalCard>
        )}

        {/* Step 2: Service */}
        {step === 2 && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/onboarding/service"
              tag="service"
              tagTone="tertiary"
            />
            <div className="space-y-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // tailor_your_experience
                </p>
                <h1 className="text-xl font-semibold tracking-tight text-foreground">
                  Your services
                </h1>
              </div>
              <div className="space-y-2">
                <HumanLabel index="04" label="What you do" />
                <Select value={serviceType} onValueChange={(v) => setServiceType(v ?? "")}>
                  <TerminalFieldWrap>
                    <SelectTrigger
                      className={cn(
                        terminalSelectTriggerClass,
                        "h-10 w-full font-[family-name:var(--font-sans)] text-sm normal-case tracking-normal"
                      )}
                    >
                      <SelectValue placeholder="Pick the closest match">
                        {serviceType || undefined}
                      </SelectValue>
                    </SelectTrigger>
                  </TerminalFieldWrap>
                  <SelectContent>
                    {SERVICE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={cn(ghostBtnClass, "flex-1")}
                >
                  $ back
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleStep2()}
                  className={cn(primaryBtnClass, "flex-1")}
                >
                  $ {loading ? "saving..." : "continue"}
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </button>
              </div>
            </div>
          </TerminalCard>
        )}

        {/* Step 3: First Client */}
        {step === 3 && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/onboarding/first_client"
              tag="client"
              tagTone="primary"
            />
            <div className="space-y-5 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                  // who_will_you_invoice_first
                </p>
                <h1 className="text-xl font-semibold tracking-tight text-foreground">
                  Add your first client
                </h1>
              </div>
              {error && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <HumanLabel index="05" label="Client name" htmlFor="clientName" />
                <TerminalFieldWrap>
                  <Input
                    id="clientName"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Acme Corp"
                    className={humanInputClass}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="space-y-2">
                <HumanLabel
                  index="06"
                  label="Client email"
                  htmlFor="clientEmail"
                  hint="// optional"
                />
                <TerminalFieldWrap>
                  <Input
                    id="clientEmail"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="client@example.com"
                    className={humanInputClass}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={cn(ghostBtnClass, "flex-1")}
                >
                  $ back
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleStep3()}
                  className={cn(primaryBtnClass, "flex-1")}
                >
                  $ {loading ? "saving..." : clientName.trim() ? "save_and_continue" : "continue"}
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </button>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleStep3({ skip: true })}
                className="block w-full pt-1 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70 transition-colors hover:text-muted-foreground"
              >
                // i&apos;ll_add_a_client_later
              </button>
            </div>
          </TerminalCard>
        )}

        {/* Step 4: Ready */}
        {step === 4 && (
          <TerminalCard className="border-primary/40">
            <WindowChrome
              title="~/payshield/onboarding/ready"
              tag="online"
              tagTone="primary"
              live
            />
            <div className="space-y-4 p-5">
              <div className="space-y-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/70">
                  // account_provisioned · session_ready
                </p>
                <h1 className="text-xl font-semibold tracking-tight text-foreground">
                  You&rsquo;re all set
                </h1>
              </div>
              <p className="text-sm text-foreground/90">
                Time to do the thing you signed up for: send your first invoice.
                It takes under 2 minutes and the 5-stage escalation engine
                starts watching it the moment you save.
              </p>
              <button
                type="button"
                onClick={handleFinish}
                className={cn(primaryBtnClass, "w-full")}
              >
                $ create_first_invoice
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
              <p className="text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
                // or{" "}
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("onboarding_complete", "engagement");
                    router.push("/dashboard");
                  }}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  explore_the_dashboard_first
                </button>
              </p>
            </div>
          </TerminalCard>
        )}
      </div>
    </div>
  );
}
