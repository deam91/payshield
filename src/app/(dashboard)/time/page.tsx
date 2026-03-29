import { createClient } from "@/lib/supabase/server";
import { startOfWeek, endOfWeek } from "date-fns";
import { TimerWidget } from "@/components/time/timer-widget";
import { TimeEntryForm } from "@/components/time/time-entry-form";
import { WeeklyView } from "@/components/time/weekly-view";
import type { Project, TimeEntry } from "@/types";

export default async function TimePage() {
  const supabase = await createClient();
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [projectsRes, entriesRes, runningRes] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("status", "active")
      .order("name"),
    supabase
      .from("time_entries")
      .select("*")
      .gte("start_time", weekStart.toISOString())
      .lte("start_time", weekEnd.toISOString())
      .order("start_time", { ascending: false }),
    supabase
      .from("time_entries")
      .select("*")
      .eq("is_running", true)
      .limit(1)
      .maybeSingle(),
  ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const entries = (entriesRes.data ?? []) as TimeEntry[];
  const runningEntry = (runningRes.data as TimeEntry) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Time Tracking</h1>
          <p className="text-sm text-muted-foreground">
            Track time across your projects
          </p>
        </div>
        <TimeEntryForm projects={projects} />
      </div>

      <TimerWidget projects={projects} initialRunning={runningEntry} />

      <WeeklyView entries={entries} projects={projects} />
    </div>
  );
}
