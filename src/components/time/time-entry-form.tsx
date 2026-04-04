"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PlusIcon } from "@heroicons/react/24/outline";
import type { Project } from "@/types";

export function TimeEntryForm({ projects }: { projects: Project[] }) {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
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

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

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
          <Button variant="outline" size="sm">
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            Log Time
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log Time Entry</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="te-project">Project</Label>
            <Select value={projectId} onValueChange={(v) => setProjectId(v ?? "")}>
              <SelectTrigger className="w-full" id="te-project">
                <SelectValue placeholder="Select project">
                  {projectId ? projects.find((p) => p.id === projectId)?.name : undefined}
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

          <div className="space-y-2">
            <Label htmlFor="te-desc">Description</Label>
            <Input
              id="te-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did you work on?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="te-date">Date</Label>
            <Input
              id="te-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="te-hours">Hours</Label>
              <Input
                id="te-hours"
                type="number"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="te-mins">Minutes</Label>
              <Input
                id="te-mins"
                type="number"
                min="0"
                max="59"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="te-billable"
              checked={billable}
              onCheckedChange={(val) => setBillable(val === true)}
            />
            <Label htmlFor="te-billable">Billable</Label>
          </div>

          <DialogFooter>
            <Button
              type="submit"
              className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
              disabled={saving || !projectId}
            >
              {saving ? "Saving..." : "Save Entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
