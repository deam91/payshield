"use client";

import { cn } from "@/lib/utils";
import { contractTemplates } from "@/lib/contracts/templates";

interface TemplateSelectorProps {
  selected: string | null;
  onChange: (templateId: string) => void;
}

export function TemplateSelector({ selected, onChange }: TemplateSelectorProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {contractTemplates.map((template, idx) => {
        const isSelected = selected === template.id;
        const num = String(idx + 1).padStart(2, "0");

        return (
          <button
            key={template.id}
            type="button"
            onClick={() => onChange(template.id)}
            className={cn(
              "group flex flex-col gap-2 rounded-md border bg-background/30 p-4 text-left font-[family-name:var(--font-tech-mono)] transition-all",
              isSelected
                ? "border-primary/60 bg-primary/5 shadow-[0_0_24px_-8px] shadow-primary"
                : "border-border/60 hover:border-primary/40 hover:bg-background/50"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-[9px] uppercase tracking-widest",
                  isSelected ? "text-primary" : "text-muted-foreground/60"
                )}
              >
                [{num}]
              </span>
              {isSelected && (
                <span className="text-[9px] uppercase tracking-widest text-primary">
                  ● selected
                </span>
              )}
            </div>
            <span
              className={cn(
                "text-[12px] font-semibold uppercase tracking-wider",
                isSelected ? "text-primary" : "text-foreground"
              )}
            >
              {template.name.toLowerCase().replace(/\s+/g, "_")}
            </span>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // {template.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
