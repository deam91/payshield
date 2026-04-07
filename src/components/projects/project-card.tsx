import Link from "next/link";
import { ProjectStatusBadge } from "./project-status-badge";
import { formatCurrency } from "@/lib/utils";
import type { Project } from "@/types";

interface ProjectCardProps {
  project: Project;
  index?: number;
  tasksDone: number;
  tasksTotal: number;
  totalHours: number;
}

export function ProjectCard({
  project,
  index,
  tasksDone,
  tasksTotal,
  totalHours,
}: ProjectCardProps) {
  const taskPct = tasksTotal > 0 ? (tasksDone / tasksTotal) * 100 : 0;
  const rowIndex =
    typeof index === "number" ? String(index + 1).padStart(2, "0") : "--";

  const rateLabel =
    project.rate_type === "hourly" && project.hourly_rate
      ? `${formatCurrency(project.hourly_rate)}/hr`
      : project.budget
        ? `${formatCurrency(project.budget)} budget`
        : null;

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group flex flex-col gap-3 rounded-md border border-border/60 bg-background/30 p-4 font-[family-name:var(--font-tech-mono)] transition-all hover:border-primary/60 hover:bg-background/50 hover:shadow-[0_0_32px_-12px] hover:shadow-primary/40"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-muted-foreground/60">
            <span className="text-primary/60">[#{rowIndex}]</span>
            <span>project</span>
          </div>
          <h3 className="mt-1 truncate text-[12px] font-semibold uppercase tracking-wider text-primary/90 group-hover:text-primary">
            {project.name}
          </h3>
          {project.client && (
            <p className="mt-0.5 truncate text-[10px] uppercase tracking-widest text-muted-foreground/80">
              // {project.client.name}
            </p>
          )}
        </div>
        <ProjectStatusBadge status={project.status} className="shrink-0" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-widest text-muted-foreground/80">
        <span>
          $ tasks{" "}
          <span className="text-foreground/90">
            {tasksDone}/{tasksTotal}
          </span>
        </span>
        <span>
          $ hours <span className="text-foreground/90">{totalHours.toFixed(1)}h</span>
        </span>
      </div>

      <div className="relative h-1 w-full overflow-hidden rounded-full border border-border/60 bg-background/60">
        <div
          className="h-full bg-tertiary/80 transition-all"
          style={{ width: `${taskPct}%` }}
        />
      </div>

      {rateLabel && (
        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
          <span className="text-muted-foreground/60">// rate</span>
          <span className="text-foreground/90">{rateLabel}</span>
        </div>
      )}
    </Link>
  );
}
