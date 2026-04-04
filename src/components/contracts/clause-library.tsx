"use client";

import { useState } from "react";
import { QuestionMarkCircleIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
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
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl bg-background/80 backdrop-blur-sm">
          <LockClosedIcon className="mb-2 size-6 text-muted-foreground" />
          <p className="text-sm font-medium">Pro plan required</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Upgrade to add protection clauses to your contracts.
          </p>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {BUILT_IN_CLAUSES.map((clause) => {
          const active = isSelected(clause.type);
          const params = localParams[clause.type] ?? clause.parameters;
          const paramKeys = Object.keys(clause.parameters);
          return (
            <div
              key={clause.type}
              className={cn(
                "rounded-xl border p-4 transition-colors",
                active
                  ? "border-primary/40 bg-primary/5"
                  : "bg-surface-low hover:border-border/80",
                disabled && "pointer-events-none opacity-60"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-sm font-medium">{clause.label}</span>
                    <Popover>
                      <PopoverTrigger
                        render={
                          <button
                            type="button"
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            aria-label={`Why ${clause.label} matters`}
                          >
                            <QuestionMarkCircleIcon className="size-3.5" />
                          </button>
                        }
                      />
                      <PopoverContent side="top" className="w-64 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground mb-1">
                          Why this matters
                        </p>
                        <p>{clause.why}</p>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {clause.description}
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
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                    active ? "bg-primary" : "bg-input"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block size-4 rounded-full bg-background shadow-lg ring-0 transition-transform",
                      active ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {active && (
                <div className="mt-3 space-y-2">
                  {/* Filled-in text preview */}
                  <p className="text-xs text-foreground/70 rounded-md bg-muted px-2.5 py-2 leading-relaxed">
                    {interpolate(clause.defaultText, params)}
                  </p>
                  {/* Editable parameters */}
                  {paramKeys.length > 0 && (
                    <div className="grid gap-1.5">
                      {paramKeys.map((key) => (
                        <div
                          key={key}
                          className="flex items-center gap-2"
                        >
                          <label className="text-xs text-muted-foreground w-24 shrink-0 capitalize">
                            {key.replace(/_/g, " ")}
                          </label>
                          <Input
                            value={String(params[key] ?? "")}
                            onChange={(e) =>
                              updateParam(clause, key, e.target.value)
                            }
                            className="h-6 text-xs"
                            size={8}
                          />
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
