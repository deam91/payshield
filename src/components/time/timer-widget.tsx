"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { PlayIcon, StopIcon } from "@heroicons/react/24/outline";
import type { Project, TimeEntry } from "@/types";
import { motion, AnimatePresence } from "framer-motion";
import { duration, easing } from "@/lib/motion";

const TIMER_STORAGE_KEY = "payshield_running_timer";

interface StoredTimer {
  entryId: string;
  projectId: string;
  taskId: string | null;
  startTime: string;
}

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TimerWidget({
  projects,
  initialRunning,
}: {
  projects: Project[];
  initialRunning: TimeEntry | null;
}) {
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id ?? ""
  );
  const [runningEntry, setRunningEntry] = useState<StoredTimer | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialize from DB running entry or localStorage
  useEffect(() => {
    if (initialRunning) {
      const timer: StoredTimer = {
        entryId: initialRunning.id,
        projectId: initialRunning.project_id,
        taskId: initialRunning.task_id ?? null,
        startTime: initialRunning.start_time,
      };
      setRunningEntry(timer);
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
      setSelectedProjectId(initialRunning.project_id);
    } else {
      const stored = localStorage.getItem(TIMER_STORAGE_KEY);
      if (stored) {
        try {
          const timer = JSON.parse(stored) as StoredTimer;
          setRunningEntry(timer);
          setSelectedProjectId(timer.projectId);
        } catch {
          localStorage.removeItem(TIMER_STORAGE_KEY);
        }
      }
    }
  }, [initialRunning]);

  // Tick interval
  useEffect(() => {
    if (runningEntry) {
      const calcElapsed = () => {
        const start = new Date(runningEntry.startTime).getTime();
        return Math.floor((Date.now() - start) / 1000);
      };
      setElapsed(calcElapsed());
      intervalRef.current = setInterval(() => {
        setElapsed(calcElapsed());
      }, 1000);
    } else {
      setElapsed(0);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [runningEntry]);

  const handleStart = useCallback(async () => {
    if (!selectedProjectId) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("time_entries")
      .insert({
        user_id: user.id,
        project_id: selectedProjectId,
        start_time: now,
        is_running: true,
        is_billable: true,
      })
      .select()
      .single();

    if (error || !data) return;

    const timer: StoredTimer = {
      entryId: data.id,
      projectId: selectedProjectId,
      taskId: null,
      startTime: now,
    };
    setRunningEntry(timer);
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
  }, [selectedProjectId, supabase]);

  const handleStop = useCallback(async () => {
    if (!runningEntry) return;
    const now = new Date();
    const start = new Date(runningEntry.startTime);
    const elapsedMs = now.getTime() - start.getTime();
    const durationMinutes = Math.floor(elapsedMs / 60000);
    const durationSeconds = Math.round((elapsedMs % 60000) / 1000);

    await supabase
      .from("time_entries")
      .update({
        end_time: now.toISOString(),
        duration_minutes: durationMinutes,
        duration_seconds: durationSeconds,
        is_running: false,
      })
      .eq("id", runningEntry.entryId);

    setRunningEntry(null);
    localStorage.removeItem(TIMER_STORAGE_KEY);
    queryClient.invalidateQueries({ queryKey: queryKeys.timeEntries.all });
  }, [runningEntry, supabase, queryClient]);

  const runningProject = projects.find(
    (p) => p.id === runningEntry?.projectId
  );

  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4">
      <AnimatePresence mode="wait">
        {runningEntry ? (
          <motion.div
            key="running"
            className="flex flex-1 items-center gap-4"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: duration.normal, ease: easing.smooth }}
          >
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Tracking time for</p>
              <p className="font-medium">{runningProject?.name ?? "Project"}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-tertiary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-tertiary" />
              </span>
              <span className="font-mono text-2xl tabular-nums text-primary">
                {formatElapsed(elapsed)}
              </span>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleStop}
            >
              <StopIcon className="size-3.5" data-icon="inline-start" />
              Stop
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            className="flex flex-1 items-center gap-4"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: duration.normal, ease: easing.smooth }}
          >
            <div className="flex-1">
              <Select
                value={selectedProjectId}
                onValueChange={(v) => setSelectedProjectId(v ?? "")}
              >
                <SelectTrigger className="w-60">
                  <SelectValue placeholder="Select project">
                    {selectedProjectId ? projects.find((p) => p.id === selectedProjectId)?.name : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
              size="sm"
              onClick={handleStart}
              disabled={!selectedProjectId}
            >
              <PlayIcon className="size-3.5" data-icon="inline-start" />
              Start Timer
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
