import Link from "next/link";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TimeEntry, Project } from "@/types";

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function WeeklyView({
  entries,
  projects,
}: {
  entries: TimeEntry[];
  projects: Project[];
}) {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const entriesByDay = days.map((day) => ({
    date: day,
    entries: entries.filter((e) => isSameDay(new Date(e.start_time), day)),
  }));

  const weekTotal = entries.reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">This Week</h2>
        <Badge variant="secondary">{formatDuration(weekTotal)} total</Badge>
      </div>

      <div className="grid gap-3">
        {entriesByDay.map(({ date, entries: dayEntries }) => {
          const dayTotal = dayEntries.reduce(
            (sum, e) => sum + (e.duration_minutes ?? 0),
            0
          );
          const isToday = isSameDay(date, new Date());

          return (
            <Card
              key={date.toISOString()}
              size="sm"
              className={isToday ? "ring-2 ring-primary/30" : ""}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>
                    {format(date, "EEEE, MMM d")}
                    {isToday && (
                      <span className="ml-2 text-xs text-primary">
                        Today
                      </span>
                    )}
                  </span>
                  <span className="text-sm font-normal text-muted-foreground">
                    {dayTotal > 0 ? formatDuration(dayTotal) : "--"}
                  </span>
                </CardTitle>
              </CardHeader>

              {dayEntries.length > 0 && (
                <CardContent>
                  <div className="space-y-2">
                    {dayEntries.map((entry) => {
                      const project = projectMap.get(entry.project_id);
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {project?.name ?? "Unknown"}
                            </span>
                            {entry.task && (
                              <Link
                                href={`/tasks/${entry.task.id}`}
                                className="text-primary text-xs hover:underline"
                              >
                                {entry.task.title}
                              </Link>
                            )}
                            {entry.description && (
                              <span className="text-muted-foreground">
                                {entry.description}
                              </span>
                            )}
                            {entry.is_billable && (
                              <Badge variant="outline" className="text-xs">
                                $
                              </Badge>
                            )}
                          </div>
                          <span className="tabular-nums text-muted-foreground">
                            {entry.duration_minutes
                              ? formatDuration(entry.duration_minutes)
                              : entry.is_running
                                ? "running..."
                                : "0m"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
