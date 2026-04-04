"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProposalMilestoneEditor } from "./proposal-milestone-editor";
import { ArrowPathIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import type { Client, CaseStudy, ProposalMilestone, SubscriptionTier } from "@/types";

interface ProposalFormProps {
  clients: Client[];
  tier: SubscriptionTier;
}

export function ProposalForm({ clients, tier }: ProposalFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [scope, setScope] = useState("");
  const [milestones, setMilestones] = useState<ProposalMilestone[]>([]);
  const [selectedCaseStudyIds, setSelectedCaseStudyIds] = useState<string[]>([]);
  const [timelineWeeks, setTimelineWeeks] = useState<string>("");
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });

  const supabase = createClient();

  const { data: caseStudies = [] } = useQuery<CaseStudy[]>({
    queryKey: queryKeys.caseStudies.current(),
    queryFn: async () => {
      const res = await fetch("/api/case-studies");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: projects = [] } = useQuery({
    queryKey: queryKeys.projects.list(),
    queryFn: async () => {
      const { data } = await supabase
        .from("projects")
        .select("id, name")
        .order("name");
      return data ?? [];
    },
  });

  const isLocked = tier === "free";

  function toggleCaseStudy(id: string) {
    setSelectedCaseStudyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleSave(navigate: boolean) {
    if (isLocked) return;
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setError(null);

    startTransition(async () => {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId || null,
          project_id: projectId || null,
          title,
          intro: intro || null,
          scope: scope || null,
          milestones,
          case_study_refs: selectedCaseStudyIds,
          timeline_weeks: timelineWeeks ? parseInt(timelineWeeks) : null,
          expires_at: expiresAt || null,
          status: "draft",
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Failed to save proposal.");
        return;
      }

      const data = await res.json();
      if (navigate) {
        router.push(`/proposals/${data.id}`);
      } else {
        router.push("/proposals");
      }
    });
  }

  if (isLocked) {
    return (
      <div className="rounded-xl border bg-surface-low p-8 text-center space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
          <LockClosedIcon className="size-6 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <h3 className="font-semibold">Proposals require Pro plan</h3>
          <p className="text-sm text-muted-foreground">
            Upgrade to Pro to create and send proposals to your clients.
          </p>
        </div>
        <Button
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          render={<Link href="/upgrade" />}
        >
          Upgrade to Pro
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Client & Project */}
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
          Client &amp; Project
        </p>
        <Card>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="client">Client</Label>
                <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a client">
                      {clientId ? clients.find((c) => c.id === clientId)?.name : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="project">Project (optional)</Label>
                <Select value={projectId} onValueChange={(v) => setProjectId(v ?? "")}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Link a project">
                      {projectId ? projects.find((p: { id: string; name: string }) => p.id === projectId)?.name : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project: { id: string; name: string }) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Overview */}
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
          Overview
        </p>
        <Card>
          <CardContent className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Website Redesign Proposal"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="intro">Introduction</Label>
              <Textarea
                id="intro"
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="Brief introduction to your proposal..."
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="scope">Scope of Work</Label>
              <Textarea
                id="scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="Describe the scope of work..."
                rows={5}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 3: Milestones */}
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
          Milestones
        </p>
        <Card>
          <CardContent className="pt-4">
            <ProposalMilestoneEditor
              milestones={milestones}
              onChange={setMilestones}
            />
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Case Studies */}
      {caseStudies.length > 0 && (
        <section>
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
            Case Studies
          </p>
          <Card>
            <CardContent className="pt-4">
              <div className="space-y-2">
                {caseStudies.map((cs) => (
                  <label
                    key={cs.id}
                    className="flex items-start gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCaseStudyIds.includes(cs.id)}
                      onChange={() => toggleCaseStudy(cs.id)}
                      className="mt-0.5 accent-primary"
                    />
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">{cs.title}</p>
                      {cs.result_metric && (
                        <p className="text-xs text-muted-foreground">
                          {cs.result_metric}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Section 5: Timeline */}
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
          Timeline
        </p>
        <Card>
          <CardContent className="pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="timeline-weeks">Timeline (weeks)</Label>
                <Input
                  id="timeline-weeks"
                  type="number"
                  min={1}
                  value={timelineWeeks}
                  onChange={(e) => setTimelineWeeks(e.target.value)}
                  placeholder="e.g. 4"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="expires-at">Proposal Expires</Label>
                <Input
                  id="expires-at"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/proposals")}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => handleSave(false)}
        >
          {isPending && (
            <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
          )}
          Save as Draft
        </Button>
        <Button
          type="button"
          disabled={isPending}
          className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
          onClick={() => handleSave(true)}
        >
          {isPending && (
            <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
          )}
          Save &amp; Preview
        </Button>
      </div>
    </div>
  );
}
