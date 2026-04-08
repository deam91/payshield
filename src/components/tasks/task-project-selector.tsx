"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  TerminalFieldWrap,
  terminalSelectTriggerClass,
} from "@/components/shared/terminal";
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
    <TerminalFieldWrap className="w-64">
      <Select value={selectedProjectId} onValueChange={handleChange}>
        <SelectTrigger className={cn(terminalSelectTriggerClass, "w-full")}>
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
  );
}
