import Link from "next/link";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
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
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, 6 - i));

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
    <TerminalCard>
      <WindowChrome
        title="~/payshield/time/week"
        tag={
          weekTotal > 0 || weekRemainderSeconds > 0
            ? formatDuration(weekTotal, weekRemainderSeconds)
            : "empty"
        }
        tagTone={weekTotal > 0 ? "primary" : "muted"}
        live={weekTotal > 0}
      />
      <div className="flex flex-col gap-3 p-4">
        {entriesByDay.map(({ date, entries: dayEntries }, i) => {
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
          const rowIndex = String(i + 1).padStart(2, "0");
          const hasDuration = dayTotal > 0 || dayRemainderSeconds > 0;

          return (
            <div
              key={date.toISOString()}
              className={`rounded-md border p-3 font-[family-name:var(--font-tech-mono)] transition-colors ${
                isToday
                  ? "border-primary/60 bg-primary/[0.04]"
                  : "border-border/60 bg-background/30"
              }`}
            >
              {/* Day header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest">
                  <span className="text-primary/60">[#{rowIndex}]</span>
                  <span className="text-foreground/90">
                    {format(date, "EEE · MMM d")}
                  </span>
                  {isToday && (
                    <span className="text-[9px] text-primary">// today</span>
                  )}
                </div>
                <span className="text-[10px] uppercase tracking-widest tabular-nums text-muted-foreground/80">
                  {hasDuration
                    ? formatDuration(dayTotal, dayRemainderSeconds)
                    : "--"}
                </span>
              </div>

              {/* Entry sub-rows */}
              {dayEntries.length === 0 ? (
                <p className="pt-1 text-[9px] uppercase tracking-widest text-muted-foreground/50">
                  // no_entries
                </p>
              ) : (
                <div className="flex flex-col gap-1.5 border-t border-dashed border-border/40 pt-2">
                  {dayEntries.map((entry) => {
                    const project = projectMap.get(entry.project_id);
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center gap-2 text-[10px] uppercase tracking-widest"
                      >
                        <span
                          className={`size-1.5 shrink-0 rounded-full ${
                            entry.is_billable
                              ? "bg-tertiary/70"
                              : "bg-muted-foreground/40"
                          }`}
                          title={entry.is_billable ? "billable" : "non-billable"}
                        />
                        <span className="min-w-0 truncate text-foreground/90">
                          {project?.name ?? "unknown"}
                        </span>
                        {entry.task && (
                          <Link
                            href={`/tasks/${entry.task.id}`}
                            className="shrink-0 text-primary/80 hover:text-primary hover:underline"
                          >
                            $ {entry.task.title}
                          </Link>
                        )}
                        {entry.description && (
                          <span className="min-w-0 truncate normal-case tracking-normal text-muted-foreground/70">
                            · {entry.description}
                          </span>
                        )}
                        <span className="ml-auto shrink-0 tabular-nums text-primary/80">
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
              )}
            </div>
          );
        })}
      </div>
    </TerminalCard>
  );
}
