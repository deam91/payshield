"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  NumberedFieldLabel,
  TerminalCard,
  TerminalFieldWrap,
  WindowChrome,
  terminalSelectTriggerClass,
} from "@/components/shared/terminal";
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

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const destructiveBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-destructive transition-all hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50";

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
  const [isStarting, setIsStarting] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startingRef = useRef(false);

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
    // Guard against double-clicks racing ahead of React state updates.
    if (startingRef.current || runningEntry) return;
    startingRef.current = true;
    setIsStarting(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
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
    } finally {
      startingRef.current = false;
      setIsStarting(false);
    }
  }, [selectedProjectId, runningEntry, supabase]);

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

  const isRunning = !!runningEntry;

  return (
    <TerminalCard>
      <WindowChrome
        title="~/payshield/time/tracker"
        tag={isRunning ? "live" : "idle"}
        tagTone={isRunning ? "primary" : "muted"}
        live={isRunning}
      />
      <div className="p-5">
        <AnimatePresence mode="wait">
          {runningEntry ? (
            <motion.div
              key="running"
              className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: duration.normal, ease: easing.smooth }}
            >
              <div className="flex flex-col gap-1">
                <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  // tracking_time_for
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[12px] font-semibold uppercase tracking-wider text-primary">
                  {runningProject?.name ?? "project"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[clamp(1.5rem,4vw,2rem)] font-semibold tabular-nums leading-none text-primary">
                  {formatElapsed(elapsed)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleStop}
                className={destructiveBtnClass}
              >
                $ stop_timer
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: duration.normal, ease: easing.smooth }}
            >
              <div className="flex flex-1 flex-col gap-1.5">
                <NumberedFieldLabel
                  index="01"
                  name="project"
                  htmlFor="tw-project"
                />
                <TerminalFieldWrap className="w-full sm:max-w-sm">
                  <Select
                    value={selectedProjectId}
                    onValueChange={(v) => setSelectedProjectId(v ?? "")}
                  >
                    <SelectTrigger
                      id="tw-project"
                      className={cn(terminalSelectTriggerClass, "w-full")}
                    >
                      <SelectValue placeholder="select_project">
                        {selectedProjectId
                          ? projects.find((p) => p.id === selectedProjectId)?.name
                          : undefined}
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
                </TerminalFieldWrap>
              </div>
              <button
                type="button"
                onClick={handleStart}
                disabled={!selectedProjectId || isStarting}
                className={primaryBtnClass}
              >
                $ {isStarting ? "starting..." : "start_timer"}
                <span
                  aria-hidden
                  className="transition-transform group-hover:translate-x-0.5"
                >
                  →
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </TerminalCard>
  );
}
