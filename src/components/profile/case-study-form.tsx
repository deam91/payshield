"use client";

import {
    NumberedFieldLabel,
    TerminalCard,
    TerminalFieldWrap,
    TerminalTextareaWrap,
    WindowChrome,
    terminalInputClass,
    terminalTextareaClass,
} from "@/components/shared/terminal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CaseStudy } from "@/types";
import { LockClosedIcon, PlusIcon, XMarkIcon } from "@heroicons/react/16/solid";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

interface CaseStudyFormProps {
  initial?: Partial<CaseStudy>;
  onSave: (data: Partial<CaseStudy>) => Promise<void>;
  onCancel: () => void;
  isAtLimit?: boolean;
}

export function CaseStudyForm({
  initial,
  onSave,
  onCancel,
  isAtLimit = false,
}: CaseStudyFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [problem, setProblem] = useState(initial?.problem ?? "");
  const [solution, setSolution] = useState(initial?.solution ?? "");
  const [metrics, setMetrics] = useState<string[]>(() => {
    const raw = initial?.result_metric ?? "";
    return raw ? raw.split("\n").filter(Boolean) : [""];
  });
  const [clientIndustry, setClientIndustry] = useState(initial?.client_industry ?? "");
  const [testimonialQuote, setTestimonialQuote] = useState(initial?.testimonial_quote ?? "");
  const [isPublic, setIsPublic] = useState(initial?.is_public ?? true);
  const [saving, setSaving] = useState(false);

  const isNew = !initial?.id;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isNew && isAtLimit) return;
    setSaving(true);
    try {
      await onSave({
        title,
        problem,
        solution,
        result_metric: metrics.filter(Boolean).join("\n") || null,
        client_industry: clientIndustry || null,
        testimonial_quote: testimonialQuote || null,
        is_public: isPublic,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (isNew && isAtLimit) {
    return (
      <TerminalCard>
        <WindowChrome title="~/payshield/profile/case-studies/new" tag="locked" tagTone="destructive" />
        <div className="flex flex-col items-center gap-3 p-8 text-center">
          <LockClosedIcon className="size-6 text-muted-foreground" />
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-destructive/80">
            // case_study_limit_reached
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            free plan caps at 1 case study
          </p>
          <Link
            href="/upgrade?from=case_study_limit"
            className="glow-primary mt-1 inline-flex items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-semibold uppercase tracking-widest text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
          >
            $ upgrade_to_pro
            <span aria-hidden>→</span>
          </Link>
        </div>
      </TerminalCard>
    );
  }

  return (
    <TerminalCard>
      <WindowChrome
        title={isNew ? "~/payshield/profile/case-studies/new" : "~/payshield/profile/case-studies/edit"}
        live
      />
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {/* 01 - Title */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <NumberedFieldLabel index="01" name="title" htmlFor="cs-title" />
            <TerminalFieldWrap>
              <Input
                id="cs-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. redesigned checkout flow for e-commerce client"
                required
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>

          {/* 02 - Problem */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="02" name="problem" htmlFor="cs-problem" />
            <TerminalTextareaWrap>
              <Textarea
                id="cs-problem"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder="what was the client's challenge?"
                rows={4}
                required
                className={terminalTextareaClass}
              />
            </TerminalTextareaWrap>
          </div>

          {/* 03 - Solution */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="03" name="solution" htmlFor="cs-solution" />
            <TerminalTextareaWrap>
              <Textarea
                id="cs-solution"
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                placeholder="how did you solve it?"
                rows={4}
                required
                className={terminalTextareaClass}
              />
            </TerminalTextareaWrap>
          </div>

          {/* 04 - Metrics */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="04" name="result_metrics[]" />
            <div className="flex flex-col gap-2">
              {metrics.map((metric, i) => (
                <div key={i} className="flex items-center gap-2">
                  <TerminalFieldWrap className="flex-1">
                    <Input
                      value={metric}
                      onChange={(e) => {
                        const next = [...metrics];
                        next[i] = e.target.value;
                        setMetrics(next);
                      }}
                      placeholder="e.g. increased conversion rate by 32%"
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                  {metrics.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMetrics(metrics.filter((_, j) => j !== i))}
                      className="shrink-0 rounded-sm border border-transparent p-1 text-muted-foreground/60 transition-all hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Remove metric"
                    >
                      <XMarkIcon className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setMetrics([...metrics, ""])}
                className="group inline-flex items-center gap-1.5 self-start font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/80 transition-colors hover:text-primary"
              >
                <PlusIcon className="size-3" />
                $ add_metric
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
              </button>
            </div>
          </div>

          {/* 05 - Industry */}
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="05" name="client_industry" htmlFor="cs-industry" />
            <TerminalFieldWrap>
              <Input
                id="cs-industry"
                value={clientIndustry}
                onChange={(e) => setClientIndustry(e.target.value)}
                placeholder="e.g. e-commerce, saas, healthcare"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>

          {/* 06 - Testimonial */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <NumberedFieldLabel index="06" name="testimonial_quote · optional" htmlFor="cs-quote" />
            <TerminalTextareaWrap>
              <Textarea
                id="cs-quote"
                value={testimonialQuote}
                onChange={(e) => setTestimonialQuote(e.target.value)}
                placeholder="a quote from the client about this project"
                rows={2}
                className={terminalTextareaClass}
              />
            </TerminalTextareaWrap>
          </div>

          {/* 07 - Visibility */}
          <div className="sm:col-span-2">
            <label
              htmlFor="cs-public"
              className="mt-2 flex cursor-pointer items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/80 hover:text-foreground"
            >
              <input
                id="cs-public"
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="sr-only"
              />
              <span>
                <span className="text-primary/60">[{isPublic ? "x" : " "}]</span> publish_on_public_profile
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-dashed border-border/50 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            $ cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "$ saving..." : "$ save_case_study"}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
          </button>
        </div>
      </form>
    </TerminalCard>
  );
}
