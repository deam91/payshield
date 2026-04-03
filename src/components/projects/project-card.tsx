import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { Project } from "@/types";

interface ProjectCardProps {
  project: Project;
  tasksDone: number;
  tasksTotal: number;
  totalHours: number;
}

const statusStyles: Record<string, string> = {
  active: "bg-tertiary/20 text-tertiary",
  completed: "bg-muted text-muted-foreground",
  archived: "bg-muted text-muted-foreground/60",
};

export function ProjectCard({
  project,
  tasksDone,
  tasksTotal,
  totalHours,
}: ProjectCardProps) {
  const taskPct = tasksTotal > 0 ? (tasksDone / tasksTotal) * 100 : 0;

  return (
    <Link
      href={`/projects/${project.id}`}
      className="block bg-card rounded-xl border p-6 hover:bg-accent/50 transition-colors"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground truncate">
            {project.name}
          </h3>
          {project.client && (
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {project.client.name}
            </p>
          )}
        </div>
        <Badge variant="secondary" className={`shrink-0 border-0 ${statusStyles[project.status]}`}>
          {project.status}
        </Badge>
      </div>

      {(project.hourly_rate || project.budget) && (
        <p className="text-sm text-primary font-medium mb-3">
          {project.rate_type === "hourly" && project.hourly_rate
            ? `${formatCurrency(project.hourly_rate)}/hr`
            : project.budget
              ? `${formatCurrency(project.budget)} budget`
              : null}
        </p>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {tasksDone}/{tasksTotal} tasks done
          </span>
          <span>{totalHours.toFixed(1)}h logged</span>
        </div>
        <div className="h-1.5 w-full bg-surface-highest rounded-full overflow-hidden">
          <div
            className="h-full bg-tertiary rounded-full transition-all"
            style={{ width: `${taskPct}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
