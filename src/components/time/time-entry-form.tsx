"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  NumberedFieldLabel,
  TerminalFieldWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
} from "@/components/shared/terminal";
import type { Project } from "@/types";

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground";
const triggerBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground";

export function TimeEntryForm({ projects }: { projects: Project[] }) {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [billable, setBillable] = useState(true);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) return;

    const h = parseInt(hours || "0", 10);
    const m = parseInt(minutes || "0", 10);
    const totalMinutes = h * 60 + m;
    if (totalMinutes <= 0) return;

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }

    const endTime = new Date(`${date}T17:00:00`);
    const startTime = new Date(endTime.getTime() - totalMinutes * 60000);

    const { error } = await supabase.from("time_entries").insert({
      user_id: user.id,
      project_id: projectId,
      description: description || null,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      duration_minutes: totalMinutes,
      is_running: false,
      is_billable: billable,
    });

    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setOpen(false);
    setDescription("");
    setHours("");
    setMinutes("");
    setDate(new Date().toISOString().split("T")[0]);
    toast.success("Time entry saved");
    queryClient.invalidateQueries({ queryKey: queryKeys.timeEntries.all });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button type="button" className={triggerBtnClass}>
            <span className="text-primary/60">›</span>
            <span>$ log_time</span>
          </button>
        }
      />
      <DialogContent
        showCloseButton={false}
        className="flex w-[92vw] max-w-lg flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl ring-0"
      >
        <WindowChrome
          title="~/payshield/time/log_entry"
          tag="log"
          tagTone="primary"
        />

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // record time after the fact · for sessions you didn&apos;t track live
          </p>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="01"
              name="project"
              htmlFor="te-project"
            />
            <TerminalFieldWrap>
              <Select
                value={projectId}
                onValueChange={(v) => setProjectId(v ?? "")}
              >
                <SelectTrigger
                  id="te-project"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="select_project">
                    {projectId
                      ? projects.find((p) => p.id === projectId)?.name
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

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="02"
              name="description"
              htmlFor="te-desc"
            />
            <TerminalFieldWrap>
              <Input
                id="te-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="what did you work on?"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="03" name="date" htmlFor="te-date" />
            <TerminalFieldWrap>
              <Input
                id="te-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <NumberedFieldLabel
                index="04"
                name="hours"
                htmlFor="te-hours"
              />
              <TerminalFieldWrap>
                <Input
                  id="te-hours"
                  type="number"
                  min="0"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="0"
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
            <div className="flex flex-col gap-1.5">
              <NumberedFieldLabel
                index="05"
                name="minutes"
                htmlFor="te-mins"
              />
              <TerminalFieldWrap>
                <Input
                  id="te-mins"
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  placeholder="0"
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            <Checkbox
              id="te-billable"
              checked={billable}
              onCheckedChange={(val) => setBillable(val === true)}
              className="size-3.5 rounded-sm"
            />
            <span>
              <span className="text-primary/60">›</span> billable
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-dashed border-border/50 pt-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={ghostBtnClass}
            >
              $ cancel
            </button>
            <button
              type="submit"
              disabled={saving || !projectId}
              className={primaryBtnClass}
            >
              $ {saving ? "saving..." : "save_entry"}
              <span
                aria-hidden
                className="transition-transform group-hover:translate-x-0.5"
              >
                →
              </span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
