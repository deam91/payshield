"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { CaseStudy } from "@/types";
import { LockClosedIcon, PlusIcon, XMarkIcon } from "@heroicons/react/16/solid";
import { useState } from "react";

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
  const [error, setError] = useState<string | null>(null);

  const isNew = !initial?.id;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isNew && isAtLimit) return;
    setError(null);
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
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (isNew && isAtLimit) {
    return (
      <div className="bg-surface-low rounded-xl border p-6 flex flex-col items-center gap-3 text-center">
        <LockClosedIcon className="size-8 text-muted-foreground" />
        <p className="font-semibold text-foreground">Case study limit reached</p>
        <p className="text-sm text-muted-foreground">
          Free accounts can add up to 2 case studies.{" "}
          <a href="/upgrade" className="text-primary underline-offset-2 hover:underline">
            Upgrade to Pro
          </a>{" "}
          to add unlimited case studies.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-surface-low rounded-xl border p-6 flex flex-col gap-4">
      <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
        {isNew ? "New case study" : "Edit case study"}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <Label htmlFor="cs-title">Title</Label>
          <Input
            id="cs-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Redesigned checkout flow for e-commerce client"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cs-problem">Problem</Label>
          <Textarea
            id="cs-problem"
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="What was the client's challenge?"
            rows={4}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cs-solution">Solution</Label>
          <Textarea
            id="cs-solution"
            value={solution}
            onChange={(e) => setSolution(e.target.value)}
            placeholder="How did you solve it?"
            rows={4}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Result metrics</Label>
          <div className="flex flex-col gap-2">
            {metrics.map((metric, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={metric}
                  onChange={(e) => {
                    const next = [...metrics];
                    next[i] = e.target.value;
                    setMetrics(next);
                  }}
                  placeholder="e.g. Increased conversion rate by 32%"
                />
                {metrics.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMetrics(metrics.filter((_, j) => j !== i))}
                    className="text-muted-foreground hover:text-destructive shrink-0"
                  >
                    <XMarkIcon className="size-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setMetrics([...metrics, ""])}
              className="flex items-center gap-1 text-xs text-primary hover:underline self-start"
            >
              <PlusIcon className="size-3" />
              Add metric
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cs-industry">Client industry</Label>
          <Input
            id="cs-industry"
            value={clientIndustry}
            onChange={(e) => setClientIndustry(e.target.value)}
            placeholder="e.g. E-commerce, SaaS, Healthcare"
          />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <Label htmlFor="cs-quote">Testimonial quote (optional)</Label>
          <Textarea
            id="cs-quote"
            value={testimonialQuote}
            onChange={(e) => setTestimonialQuote(e.target.value)}
            placeholder="A quote from the client about this project"
            rows={2}
          />
        </div>

        <div className="sm:col-span-2 flex items-center gap-2">
          <input
            id="cs-public"
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="size-4 rounded border-border accent-primary"
          />
          <Label htmlFor="cs-public" className="cursor-pointer font-normal">
            Show on public profile
          </Label>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2 justify-end pt-1">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save case study"}
        </Button>
      </div>
    </form>
  );
}
