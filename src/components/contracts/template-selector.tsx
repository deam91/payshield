"use client";

import { cn } from "@/lib/utils";
import { contractTemplates } from "@/lib/contracts/templates";
import { FileText, Briefcase, RefreshCw, ShieldCheck, Users } from "lucide-react";

const templateIcons: Record<string, React.ElementType> = {
  "freelance-service": FileText,
  "project-based": Briefcase,
  retainer: RefreshCw,
  nda: ShieldCheck,
  subcontractor: Users,
};

interface TemplateSelectorProps {
  selected: string | null;
  onChange: (templateId: string) => void;
}

export function TemplateSelector({ selected, onChange }: TemplateSelectorProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {contractTemplates.map((template) => {
        const Icon = templateIcons[template.id] ?? FileText;
        const isSelected = selected === template.id;

        return (
          <button
            key={template.id}
            type="button"
            onClick={() => onChange(template.id)}
            className={cn(
              "flex flex-col gap-2 rounded-xl border p-4 text-left transition-all hover:border-[#4C6FFF]/50 hover:shadow-sm",
              isSelected
                ? "border-[#4C6FFF] bg-[#4C6FFF]/5 ring-2 ring-[#4C6FFF]/20"
                : "border-border bg-white"
            )}
          >
            <div className="flex items-center gap-2">
              <Icon
                className={cn(
                  "size-4",
                  isSelected ? "text-[#4C6FFF]" : "text-muted-foreground"
                )}
              />
              <span className="text-sm font-medium">{template.name}</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {template.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
