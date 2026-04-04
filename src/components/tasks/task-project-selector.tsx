"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import type { Project } from "@/types";

export function TaskProjectSelector({
  projects,
  selectedProjectId,
}: {
  projects: Project[];
  selectedProjectId: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleChange(projectId: string | null) {
    if (!projectId) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("project", projectId);
    router.push(`/tasks?${params.toString()}`);
  }

  if (projects.length === 0) return null;

  return (
    <Select value={selectedProjectId} onValueChange={handleChange}>
      <SelectTrigger className="w-64">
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
  );
}
