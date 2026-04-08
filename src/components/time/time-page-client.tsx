"use client";

import Link from "next/link";
import { startOfWeek } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchActiveProjects,
  fetchWeeklyTimeEntriesWithTasks,
  fetchRunningTimeEntry,
  fetchAllClientNames,
  fetchCurrentProfile,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { TimerWidget } from "@/components/time/timer-widget";
import { TimeEntryForm } from "@/components/time/time-entry-form";
import { WeeklyView } from "@/components/time/weekly-view";
import { ProjectQuickCreate } from "@/components/projects/project-quick-create";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";

interface TimePageClientProps {
  userId: string;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground";

export function TimePageClient({ userId }: TimePageClientProps) {
  const supabase = createClient();

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString();

  const { data: projects = [] } = useQuery({
    queryKey: queryKeys.projects.list("active"),
    queryFn: () => fetchActiveProjects(supabase),
  });

  const { data: entries = [] } = useQuery({
    queryKey: queryKeys.timeEntries.weekly(weekStartKey),
    queryFn: () => fetchWeeklyTimeEntriesWithTasks(supabase, weekStartKey),
  });

  const { data: runningEntry = null } = useQuery({
    queryKey: queryKeys.timeEntries.running(),
    queryFn: () => fetchRunningTimeEntry(supabase),
  });

  const { data: clients = [] } = useQuery({
    queryKey: queryKeys.clients.list(),
    queryFn: () => fetchAllClientNames(supabase),
  });

  const { data: profile = null } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  useRealtimeInvalidation(["time_entries"]);

  const tier = profile?.subscription_tier ?? "free";
  const runningCount = runningEntry ? 1 : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // {projects.length} {projects.length === 1 ? "project" : "projects"} ·{" "}
          {runningCount} running
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ProjectQuickCreate
            clients={clients}
            tier={tier}
            projectCount={projects.length}
          />
          <a
            href="/api/export?type=time"
            download
            className={ghostBtnClass}
          >
            $ export_csv
          </a>
          <TimeEntryForm projects={projects} />
        </div>
      </div>

      {projects.length === 0 ? (
        <TerminalCard>
          <WindowChrome
            title="~/payshield/time/empty"
            tag="noop"
            tagTone="muted"
          />
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
              $ no_projects
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // create a project to start tracking time
            </p>
            <Link href="/projects/new" className={`${primaryBtnClass} mt-2`}>
              $ new_project
              <span
                aria-hidden
                className="transition-transform group-hover:translate-x-0.5"
              >
                →
              </span>
            </Link>
          </div>
        </TerminalCard>
      ) : (
        <>
          <TimerWidget projects={projects} initialRunning={runningEntry} />
          <WeeklyView entries={entries} projects={projects} />
        </>
      )}
    </div>
  );
}
