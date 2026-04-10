"use client";

import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import type { CaseStudy } from "@/types";
import { CheckBadgeIcon, PencilIcon, TrashIcon } from "@heroicons/react/16/solid";

interface CaseStudyCardProps {
  caseStudy: CaseStudy;
  index?: number;
  onEdit?: (cs: CaseStudy) => void;
  onDelete?: (id: string) => void;
  /** When true, hides edit/delete controls (used on public profile) */
  readOnly?: boolean;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function CaseStudyCard({
  caseStudy,
  index,
  onEdit,
  onDelete,
  readOnly = false,
}: CaseStudyCardProps) {
  const {
    id,
    title,
    problem,
    solution,
    result_metric,
    client_industry,
    is_client_verified,
    testimonial_quote,
  } = caseStudy;

  const slug = slugify(title);
  const filePath = `~/payshield/profile/case-studies/${slug}`;
  const label = index ? String(index).padStart(2, "0") : "01";

  return (
    <TerminalCard>
      <WindowChrome title={filePath} />
      <div className="flex flex-col gap-4 p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
              <span className="text-primary/60">//</span>
              <span>case_study.{label}</span>
            </div>
            <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground">
              {title}
            </h3>
            {client_industry && (
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // industry: {client_industry.toLowerCase()}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {is_client_verified && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-tertiary/40 bg-tertiary/10 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] font-semibold uppercase tracking-widest text-tertiary">
                <CheckBadgeIcon className="size-3" />
                [ verified ]
              </span>
            )}
            {!readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit?.(caseStudy)}
                  aria-label="Edit case study"
                  className="rounded-sm border border-transparent p-1 text-muted-foreground/70 transition-all hover:border-border/60 hover:bg-background/60 hover:text-foreground"
                >
                  <PencilIcon className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(id)}
                  aria-label="Delete case study"
                  className="rounded-sm border border-transparent p-1 text-muted-foreground/70 transition-all hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                >
                  <TrashIcon className="size-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Result metric */}
        {result_metric && (
          <div className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2.5">
            <div className="mb-1 flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
              <span className="text-primary/60">$</span>
              <span>result</span>
              <span className="opacity-40">→</span>
            </div>
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-foreground whitespace-pre-line">
              {result_metric}
            </p>
          </div>
        )}

        {/* Problem / Solution */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
              <span className="text-primary/60">›</span>
              <span>problem</span>
            </div>
            <p className="line-clamp-3 text-sm leading-relaxed text-foreground/85">{problem}</p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70">
              <span className="text-primary/60">›</span>
              <span>solution</span>
            </div>
            <p className="line-clamp-3 text-sm leading-relaxed text-foreground/85">{solution}</p>
          </div>
        </div>

        {/* Testimonial */}
        {testimonial_quote && (
          <blockquote className="border-l-2 border-primary/40 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-muted-foreground/80">
            <span className="text-muted-foreground/40">{`// `}</span>
            &ldquo;{testimonial_quote}&rdquo;
          </blockquote>
        )}
      </div>
    </TerminalCard>
  );
}
