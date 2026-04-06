import Link from "next/link";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TimeEntry, Project } from "@/types";

function formatDuration(minutes: number, seconds?: number | null): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const s = seconds ?? 0;
  if (h === 0 && m === 0) return `0m ${s}s`;
  if (h === 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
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

  const weekTotalMinutes = entries.reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0
  );
  const weekTotalSeconds = entries.reduce(
    (sum, e) => sum + (e.duration_seconds ?? 0),
    0
  );
  const weekTotal = weekTotalMinutes + Math.floor(weekTotalSeconds / 60);
  const weekRemainderSeconds = weekTotalSeconds % 60;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">This Week</h2>
        <Badge variant="secondary">
          {formatDuration(weekTotal, weekRemainderSeconds)} total
        </Badge>
      </div>

      <div className="grid gap-3">
        {entriesByDay.map(({ date, entries: dayEntries }) => {
          const dayTotalMinutes = dayEntries.reduce(
            (sum, e) => sum + (e.duration_minutes ?? 0),
            0
          );
          const dayTotalSeconds = dayEntries.reduce(
            (sum, e) => sum + (e.duration_seconds ?? 0),
            0
          );
          const dayTotal = dayTotalMinutes + Math.floor(dayTotalSeconds / 60);
          const dayRemainderSeconds = dayTotalSeconds % 60;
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
                    {dayTotal > 0 || dayRemainderSeconds > 0
                      ? formatDuration(dayTotal, dayRemainderSeconds)
                      : "--"}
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
                            {entry.is_running
                              ? "running..."
                              : formatDuration(
                                  entry.duration_minutes ?? 0,
                                  entry.duration_seconds
                                )}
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
