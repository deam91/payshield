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
import { Button } from "@/components/ui/button";
import { TimerWidget } from "@/components/time/timer-widget";
import { TimeEntryForm } from "@/components/time/time-entry-form";
import { WeeklyView } from "@/components/time/weekly-view";
import { ProjectQuickCreate } from "@/components/projects/project-quick-create";
import { ArrowDownTrayIcon, RectangleGroupIcon } from "@heroicons/react/24/outline";

interface TimePageClientProps {
  userId: string;
}

export function TimePageClient({ userId }: TimePageClientProps) {
  const supabase = createClient();

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekStartKey = weekStart.toISOString().slice(0, 10);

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Time Tracking</h1>
          <p className="text-sm text-muted-foreground">
            Track time across your projects
          </p>
        </div>
        <div className="flex gap-2">
          <ProjectQuickCreate
            clients={clients}
            tier={tier}
            projectCount={projects.length}
          />
          <Button
            variant="outline"
            size="sm"
            render={<a href="/api/export?type=time" download />}
          >
            <ArrowDownTrayIcon className="size-3.5" data-icon="inline-start" />
            Export CSV
          </Button>
          <TimeEntryForm projects={projects} />
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <RectangleGroupIcon className="size-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-4">
            Create a project to start tracking time.
          </p>
          <Link
            href="/projects/new"
            className="text-sm text-primary font-medium hover:underline"
          >
            Go to Projects
          </Link>
        </div>
      ) : (
        <>
          <TimerWidget projects={projects} initialRunning={runningEntry} />
          <WeeklyView entries={entries} projects={projects} />
        </>
      )}
    </div>
  );
}
