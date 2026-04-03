"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CaseStudy } from "@/types";
import { CheckBadgeIcon, PencilIcon, TrashIcon } from "@heroicons/react/16/solid";

interface CaseStudyCardProps {
  caseStudy: CaseStudy;
  onEdit?: (cs: CaseStudy) => void;
  onDelete?: (id: string) => void;
  /** When true, hides edit/delete controls (used on public profile) */
  readOnly?: boolean;
}

export function CaseStudyCard({
  caseStudy,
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

  return (
    <div className="bg-surface-low rounded-xl border p-6 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground leading-snug">{title}</h3>
          {client_industry && (
            <p className="text-xs text-muted-foreground mt-0.5">{client_industry}</p>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {is_client_verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-tertiary/15 text-tertiary text-xs font-semibold px-2 py-0.5">
              <CheckBadgeIcon className="size-3" />
              Client verified
            </span>
          )}
          {!readOnly && (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit?.(caseStudy)}
                aria-label="Edit case study"
              >
                <PencilIcon className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onDelete?.(id)}
                aria-label="Delete case study"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <TrashIcon className="size-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Result metric — prominent */}
      {result_metric && (
        <div className="rounded-lg bg-primary/8 border border-primary/15 px-4 py-2.5">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-0.5">
            Result
          </p>
          <p className="font-semibold text-foreground">{result_metric}</p>
        </div>
      )}

      {/* Problem / Solution */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Problem
          </p>
          <p className={cn("text-sm text-foreground/80 leading-relaxed", "line-clamp-3")}>
            {problem}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Solution
          </p>
          <p className={cn("text-sm text-foreground/80 leading-relaxed", "line-clamp-3")}>
            {solution}
          </p>
        </div>
      </div>

      {/* Testimonial */}
      {testimonial_quote && (
        <blockquote className="border-l-2 border-primary/30 pl-3 text-sm italic text-muted-foreground leading-relaxed">
          &ldquo;{testimonial_quote}&rdquo;
        </blockquote>
      )}
    </div>
  );
}
