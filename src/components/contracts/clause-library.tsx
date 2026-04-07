"use client";

import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { TerminalFieldWrap, terminalInputClass } from "@/components/shared/terminal";
import { cn } from "@/lib/utils";
import type { ContractClause } from "@/types";

interface BuiltInClause {
  type: string;
  label: string;
  description: string;
  why: string;
  defaultText: string;
  parameters: Record<string, string | number>;
}

const BUILT_IN_CLAUSES: BuiltInClause[] = [
  {
    type: "kill_fee",
    label: "Kill Fee",
    description: "Protects you if the client cancels mid-project.",
    why: "Clients sometimes disappear after you've invested significant time. A kill fee ensures you're compensated for work done.",
    defaultText:
      "If the client cancels this project after work has begun, a kill fee of {percentage}% of the remaining contract value is due within 14 days.",
    parameters: { percentage: 25 },
  },
  {
    type: "revision_cap",
    label: "Revision Cap",
    description: "Limits the number of revision rounds included.",
    why: "Unlimited revisions erode your effective hourly rate. Set a clear limit upfront.",
    defaultText:
      "This contract includes {rounds} rounds of revisions. Additional revision rounds are billed at {rate}/hr.",
    parameters: { rounds: 2, rate: "€80" },
  },
  {
    type: "scope_lock",
    label: "Scope Lock",
    description: "Prevents scope expansion without a signed change order.",
    why: '"Can you also just..." is how 10% projects become 40% projects. This clause formalizes any additions.',
    defaultText:
      "Any additions to the agreed scope require a written change order signed by both parties before work begins.",
    parameters: {},
  },
  {
    type: "ip_transfer",
    label: "IP Transfer",
    description: "Defines when intellectual property transfers to the client.",
    why: "IP is your leverage. Transferring it before payment leaves you with nothing to negotiate with.",
    defaultText:
      "All intellectual property created under this contract transfers to the client upon receipt of final payment in full.",
    parameters: {},
  },
  {
    type: "nda",
    label: "Confidentiality (NDA)",
    description: "Protects client confidential information.",
    why: "Standard practice for most client engagements. Builds trust and protects both parties.",
    defaultText:
      "Both parties agree to keep confidential any non-public information shared during the course of this engagement.",
    parameters: {},
  },
  {
    type: "late_payment",
    label: "Late Payment",
    description: "Charges interest on overdue invoices.",
    why: "Incentivises clients to pay on time without requiring you to chase.",
    defaultText:
      "Invoices unpaid after {grace_days} days accrue interest at {rate}% per month.",
    parameters: { grace_days: 14, rate: 1.5 },
  },
];

function interpolate(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    key in params ? String(params[key]) : `{${key}}`
  );
}

export interface ClauseLibraryProps {
  selected: ContractClause[];
  onChange: (clauses: ContractClause[]) => void;
  disabled?: boolean;
}

export function ClauseLibrary({
  selected,
  onChange,
  disabled = false,
}: ClauseLibraryProps) {
  // Local parameter state — keyed by clause type
  const [localParams, setLocalParams] = useState<
    Record<string, Record<string, string | number>>
  >(() => {
    const init: Record<string, Record<string, string | number>> = {};
    for (const clause of BUILT_IN_CLAUSES) {
      const existing = selected.find((s) => s.type === clause.type);
      init[clause.type] = existing?.parameters ?? { ...clause.parameters };
    }
    return init;
  });

  function isSelected(type: string): boolean {
    return selected.some((c) => c.type === type);
  }

  function toggleClause(clause: BuiltInClause) {
    if (disabled) return;
    if (isSelected(clause.type)) {
      onChange(selected.filter((c) => c.type !== clause.type));
    } else {
      const params = localParams[clause.type] ?? { ...clause.parameters };
      onChange([
        ...selected,
        {
          type: clause.type,
          label: clause.label,
          text: interpolate(clause.defaultText, params),
          parameters: params,
        },
      ]);
    }
  }

  function updateParam(
    clause: BuiltInClause,
    key: string,
    value: string | number
  ) {
    if (disabled) return;
    const updated = { ...(localParams[clause.type] ?? {}), [key]: value };
    setLocalParams((prev) => ({ ...prev, [clause.type]: updated }));
    if (isSelected(clause.type)) {
      onChange(
        selected.map((c) =>
          c.type === clause.type
            ? {
                ...c,
                parameters: updated,
                text: interpolate(clause.defaultText, updated),
              }
            : c
        )
      );
    }
  }

  return (
    <div className="relative">
      {disabled && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-md border border-dashed border-border/60 bg-background/85 backdrop-blur-sm">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
            $ pro_plan_required
          </p>
          <p className="mt-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // upgrade to add protection clauses
          </p>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {BUILT_IN_CLAUSES.map((clause, idx) => {
          const active = isSelected(clause.type);
          const params = localParams[clause.type] ?? clause.parameters;
          const paramKeys = Object.keys(clause.parameters);
          const num = String(idx + 1).padStart(2, "0");
          return (
            <div
              key={clause.type}
              className={cn(
                "rounded-md border bg-background/30 p-4 font-[family-name:var(--font-tech-mono)] transition-colors",
                active
                  ? "border-primary/60 bg-primary/5"
                  : "border-border/60 hover:border-primary/40 hover:bg-background/50",
                disabled && "pointer-events-none opacity-60"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-1.5">
                    <span
                      className={cn(
                        "text-[9px] uppercase tracking-widest",
                        active ? "text-primary" : "text-muted-foreground/60"
                      )}
                    >
                      [{num}]
                    </span>
                    <span
                      className={cn(
                        "text-[11px] font-semibold uppercase tracking-wider",
                        active ? "text-primary" : "text-foreground"
                      )}
                    >
                      {clause.label.toLowerCase().replace(/\s+/g, "_")}
                    </span>
                    <Popover>
                      <PopoverTrigger
                        render={
                          <button
                            type="button"
                            className="text-[10px] uppercase tracking-widest text-muted-foreground/60 transition-colors hover:text-foreground"
                            aria-label={`Why ${clause.label} matters`}
                          >
                            [?]
                          </button>
                        }
                      />
                      <PopoverContent
                        side="top"
                        className="w-64 rounded-md border border-border/60 bg-surface-low/95 p-3 text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm"
                      >
                        <p className="mb-1 font-semibold text-foreground">
                          // why this matters
                        </p>
                        <p className="normal-case tracking-normal">{clause.why}</p>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
                    // {clause.description}
                  </p>
                </div>
                {/* Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => toggleClause(clause)}
                  disabled={disabled}
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50",
                    active ? "border-primary/60 bg-primary/20" : "border-border/60 bg-background/40"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none absolute top-[2px] inline-block size-3.5 rounded-[2px] transition-transform",
                      active ? "translate-x-[18px] bg-primary" : "translate-x-[2px] bg-muted-foreground/50"
                    )}
                  />
                </button>
              </div>

              {active && (
                <div className="mt-3 space-y-2">
                  <p className="rounded-md border border-border/40 bg-background/40 px-2.5 py-2 text-[10px] uppercase tracking-widest leading-relaxed text-foreground/70">
                    {interpolate(clause.defaultText, params)}
                  </p>
                  {paramKeys.length > 0 && (
                    <div className="grid gap-1.5">
                      {paramKeys.map((key) => (
                        <div key={key} className="flex items-center gap-2">
                          <label className="w-24 shrink-0 text-[9px] uppercase tracking-widest text-muted-foreground/70">
                            $ {key.replace(/_/g, "_")} →
                          </label>
                          <TerminalFieldWrap className="flex-1">
                            <Input
                              value={String(params[key] ?? "")}
                              onChange={(e) =>
                                updateParam(clause, key, e.target.value)
                              }
                              className={cn(terminalInputClass, "h-7 text-[11px]")}
                            />
                          </TerminalFieldWrap>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
