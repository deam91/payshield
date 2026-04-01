import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { startOfWeek, endOfWeek } from "date-fns";
import { Button } from "@/components/ui/button";
import { TimerWidget } from "@/components/time/timer-widget";
import { TimeEntryForm } from "@/components/time/time-entry-form";
import { WeeklyView } from "@/components/time/weekly-view";
import { ProjectQuickCreate } from "@/components/projects/project-quick-create";
import { ArrowDownTrayIcon, RectangleGroupIcon } from "@heroicons/react/24/outline";
import type { Project, TimeEntry, Client, Profile } from "@/types";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function TimePage() {
  const supabase = await createClient();
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [projectsRes, entriesRes, runningRes, clientsRes, profileRes] =
    await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .eq("status", "active")
        .order("name"),
      supabase
        .from("time_entries")
        .select("*, task:tasks(id, title)")
        .gte("start_time", weekStart.toISOString())
        .lte("start_time", weekEnd.toISOString())
        .order("start_time", { ascending: false }),
      supabase
        .from("time_entries")
        .select("*")
        .eq("is_running", true)
        .limit(1)
        .maybeSingle(),
      supabase.from("clients").select("id, name").order("name"),
      supabase
        .from("profiles")
        .select("subscription_tier")
        .eq("id", user!.id)
        .single(),
    ]);

  const projects = (projectsRes.data ?? []) as Project[];
  const entries = (entriesRes.data ?? []) as TimeEntry[];
  const runningEntry = (runningRes.data as TimeEntry) ?? null;
  const clients = (clientsRes.data ?? []) as Client[];
  const profile = profileRes.data as Pick<Profile, "subscription_tier"> | null;
  const tier = profile?.subscription_tier ?? "free";

  return (
    <div className="space-y-6">
      <RealtimeRefresher tables={["time_entries"]} />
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
