import { cn } from "@/lib/utils";
import type { Project } from "@/types";

type ProjectStatus = Project["status"];

const BASE =
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest";

const STATUS_TONE: Record<ProjectStatus, string> = {
  active: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  completed: "border-border/40 bg-background/30 text-muted-foreground/70",
  archived: "border-border/60 bg-background/40 text-muted-foreground/60",
};

const STATUS_DOT: Record<ProjectStatus, string> = {
  active: "bg-tertiary",
  completed: "bg-muted-foreground/50",
  archived: "bg-muted-foreground/40",
};

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
  className?: string;
}

export function ProjectStatusBadge({ status, className }: ProjectStatusBadgeProps) {
  const isLive = status === "active";
  return (
    <span className={cn(BASE, STATUS_TONE[status], className)}>
      <span className="relative flex size-1.5">
        {isLive && (
          <span
            className={cn(
              "absolute inline-flex size-full animate-ping rounded-full opacity-60",
              STATUS_DOT[status]
            )}
          />
        )}
        <span className={cn("relative inline-flex size-1.5 rounded-full", STATUS_DOT[status])} />
      </span>
      {status}
    </span>
  );
}
