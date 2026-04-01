"use client";

import { cn } from "@/lib/utils";
import { contractTemplates } from "@/lib/contracts/templates";
import { DocumentTextIcon, BriefcaseIcon, ArrowPathIcon, ShieldCheckIcon, UserGroupIcon } from "@heroicons/react/24/outline";

const templateIcons: Record<string, React.ElementType> = {
  "freelance-service": DocumentTextIcon,
  "project-based": BriefcaseIcon,
  retainer: ArrowPathIcon,
  nda: ShieldCheckIcon,
  subcontractor: UserGroupIcon,
};

interface TemplateSelectorProps {
  selected: string | null;
  onChange: (templateId: string) => void;
}

export function TemplateSelector({ selected, onChange }: TemplateSelectorProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {contractTemplates.map((template) => {
        const Icon = templateIcons[template.id] ?? DocumentTextIcon;
        const isSelected = selected === template.id;

        return (
          <button
            key={template.id}
            type="button"
            onClick={() => onChange(template.id)}
            className={cn(
              "flex flex-col gap-2 rounded-xl border p-4 text-left transition-all hover:border-primary/50 hover:shadow-sm",
              isSelected
                ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                : "border-border bg-card"
            )}
          >
            <div className="flex items-center gap-2">
              <Icon
                className={cn(
                  "size-4",
                  isSelected ? "text-primary" : "text-muted-foreground"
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
