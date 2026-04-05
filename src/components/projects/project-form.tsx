"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Client, Project } from "@/types";

interface ProjectFormProps {
  clients: Client[];
  project?: Project;
  onSuccess?: (projectId: string) => void;
}

export function ProjectForm({ clients, project, onSuccess }: ProjectFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientId, setClientId] = useState(project?.client_id ?? "");
  const [rateType, setRateType] = useState<"hourly" | "fixed">(
    project?.rate_type ?? "hourly"
  );

  const isEdit = !!project;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const values = {
      name: formData.get("name") as string,
      client_id: clientId || null,
      description: (formData.get("description") as string) || null,
      rate_type: rateType,
      hourly_rate:
        rateType === "hourly"
          ? parseFloat(formData.get("hourly_rate") as string) || null
          : null,
      budget:
        rateType === "fixed"
          ? parseFloat(formData.get("budget") as string) || null
          : null,
    };

    if (isEdit) {
      const { error: updateError } = await supabase
        .from("projects")
        .update(values)
        .eq("id", project.id);

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }

      if (onSuccess) {
        onSuccess(project.id);
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.usage.counts() });
        router.push(`/projects/${project.id}`);
      }
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Not authenticated");
        setLoading(false);
        return;
      }

      const { data, error: insertError } = await supabase
        .from("projects")
        .insert({ ...values, user_id: user.id })
        .select("id")
        .single();

      if (insertError || !data) {
        setError(insertError?.message ?? "Failed to create project");
        setLoading(false);
        return;
      }

      if (onSuccess) {
        onSuccess(data.id);
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.usage.counts() });
        router.push(`/projects/${data.id}`);
      }
    }

    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Project Name *</Label>
          <Input
            id="name"
            name="name"
            required
            defaultValue={project?.name ?? ""}
            placeholder="e.g. Website Redesign"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="client">Client</Label>
          <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="No client">
                {clientId ? clients.find((c) => c.id === clientId)?.name : undefined}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">No client</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Rate Type</Label>
          <Select
            value={rateType}
            onValueChange={(v) => {
              if (v === "hourly" || v === "fixed") setRateType(v);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {rateType === "hourly" ? "Hourly" : "Fixed Price"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="fixed">Fixed Price</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {rateType === "hourly" ? (
          <div className="space-y-2">
            <Label htmlFor="hourly_rate">Hourly Rate ($)</Label>
            <Input
              id="hourly_rate"
              name="hourly_rate"
              type="number"
              min="0"
              step="0.01"
              defaultValue={project?.hourly_rate ?? ""}
              placeholder="0.00"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="budget">Total Budget ($)</Label>
            <Input
              id="budget"
              name="budget"
              type="number"
              min="0"
              step="0.01"
              defaultValue={project?.budget ?? ""}
              placeholder="0.00"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={project?.description ?? ""}
          placeholder="Brief project description..."
          rows={3}
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button
          type="submit"
          disabled={loading}
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
        >
          {loading
            ? isEdit
              ? "Saving..."
              : "Creating..."
            : isEdit
              ? "Save Changes"
              : "Create Project"}
        </Button>
        {!onSuccess && (
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/projects")}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
