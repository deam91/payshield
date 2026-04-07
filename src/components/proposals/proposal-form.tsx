"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  NumberedFieldLabel,
  TerminalCard,
  TerminalFieldWrap,
  TerminalTextareaWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";
import { ProposalMilestoneEditor } from "./proposal-milestone-editor";
import type { Client, CaseStudy, ProposalMilestone, SubscriptionTier } from "@/types";
import { toast } from "sonner";

interface ProposalFormProps {
  clients: Client[];
  tier: SubscriptionTier;
}

const TAB_VALUES = ["client", "scope", "milestones", "terms"] as const;
type TabValue = (typeof TAB_VALUES)[number];

const TAB_NUMBERS: Record<TabValue, string> = {
  client: "01",
  scope: "02",
  milestones: "03",
  terms: "04",
};

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

const sectionBodyClass = "flex flex-col gap-5 p-5";

export function ProposalForm({ clients, tier }: ProposalFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<TabValue>("client");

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
      toast.error("Title is required.");
      setActiveTab("client");
      return;
    }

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
        toast.error(body.error ?? "Failed to save proposal.");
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
      <TerminalCard>
        <WindowChrome
          title="~/payshield/proposals/new"
          tag="locked"
          tagTone="muted"
        />
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
            $ pro_plan_required
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // upgrade to create and send proposals to your clients
          </p>
          <Link href="/upgrade" className={`${primaryBtnClass} mt-3`}>
            $ upgrade_to_pro
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>
      </TerminalCard>
    );
  }

  function NavRow({
    onBack,
    onContinue,
    continueLabel = "continue",
    showBack = true,
    loading = false,
  }: {
    onBack?: () => void;
    onContinue: () => void;
    continueLabel?: string;
    showBack?: boolean;
    loading?: boolean;
  }) {
    return (
      <div className="flex items-center justify-between gap-2 border-t border-dashed border-border/50 pt-4">
        {showBack ? (
          <button type="button" onClick={onBack} className={ghostBtnClass}>
            ← $ back
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onContinue}
          disabled={loading}
          className={primaryBtnClass}
        >
          $ {loading ? "saving..." : continueLabel}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      </div>
    );
  }

  const nextTab = (current: TabValue): TabValue => {
    const idx = TAB_VALUES.indexOf(current);
    return TAB_VALUES[Math.min(idx + 1, TAB_VALUES.length - 1)];
  };
  const prevTab = (current: TabValue): TabValue => {
    const idx = TAB_VALUES.indexOf(current);
    return TAB_VALUES[Math.max(idx - 1, 0)];
  };

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)}>
        <TabsList className="flex w-full gap-1 rounded-md border border-border/60 bg-background/40 p-1">
          {TAB_VALUES.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="flex-1 rounded-sm font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70 data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
            >
              <span className="text-primary/60">{TAB_NUMBERS[tab]}</span>
              <span className="mx-1 opacity-30">/</span>
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── Tab 1: Client ─────────────────────────────────── */}
        <TabsContent value="client" className="mt-4">
          <TerminalCard>
            <WindowChrome title="~/proposals/new/01.client" tag="meta" tagTone="primary" />
            <div className={sectionBodyClass}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="00" name="client" htmlFor="pf-client" />
                  <TerminalFieldWrap>
                    <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
                      <SelectTrigger id="pf-client" className={cn(terminalSelectTriggerClass, "w-full")}>
                        <SelectValue placeholder="select a client">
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
                  </TerminalFieldWrap>
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="01" name="project · optional" htmlFor="pf-project" />
                  <TerminalFieldWrap>
                    <Select value={projectId} onValueChange={(v) => setProjectId(v ?? "")}>
                      <SelectTrigger id="pf-project" className={cn(terminalSelectTriggerClass, "w-full")}>
                        <SelectValue placeholder="link a project">
                          {projectId
                            ? projects.find((p: { id: string; name: string }) => p.id === projectId)?.name
                            : undefined}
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
                  </TerminalFieldWrap>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="02" name="title · required" htmlFor="pf-title" />
                <TerminalFieldWrap>
                  <Input
                    id="pf-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. website_redesign_proposal"
                    className={terminalInputClass}
                  />
                </TerminalFieldWrap>
              </div>
              <NavRow
                showBack={false}
                onContinue={() => setActiveTab(nextTab("client"))}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 2: Scope ──────────────────────────────────── */}
        <TabsContent value="scope" className="mt-4">
          <TerminalCard>
            <WindowChrome title="~/proposals/new/02.scope" tag="scope" tagTone="primary" />
            <div className={sectionBodyClass}>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="01" name="introduction" htmlFor="pf-intro" />
                <TerminalTextareaWrap>
                  <Textarea
                    id="pf-intro"
                    value={intro}
                    onChange={(e) => setIntro(e.target.value)}
                    placeholder="brief introduction to your proposal..."
                    rows={3}
                    className={terminalTextareaClass}
                  />
                </TerminalTextareaWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="02" name="scope_of_work" htmlFor="pf-scope" />
                <TerminalTextareaWrap>
                  <Textarea
                    id="pf-scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    placeholder="describe the scope of work..."
                    rows={6}
                    className={terminalTextareaClass}
                  />
                </TerminalTextareaWrap>
              </div>
              <NavRow
                onBack={() => setActiveTab(prevTab("scope"))}
                onContinue={() => setActiveTab(nextTab("scope"))}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 3: Milestones ─────────────────────────────── */}
        <TabsContent value="milestones" className="mt-4">
          <TerminalCard>
            <WindowChrome
              title="~/proposals/new/03.milestones"
              tag={`${milestones.length}`}
              tagTone={milestones.length > 0 ? "primary" : "muted"}
            />
            <div className={sectionBodyClass}>
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // break your project into payment milestones
              </p>
              <ProposalMilestoneEditor
                milestones={milestones}
                onChange={setMilestones}
              />
              <NavRow
                onBack={() => setActiveTab(prevTab("milestones"))}
                onContinue={() => setActiveTab(nextTab("milestones"))}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 4: Terms ──────────────────────────────────── */}
        <TabsContent value="terms" className="mt-4">
          <TerminalCard>
            <WindowChrome title="~/proposals/new/04.terms" tag="terms" tagTone="tertiary" />
            <div className={sectionBodyClass}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="01" name="timeline_weeks" htmlFor="pf-weeks" />
                  <TerminalFieldWrap>
                    <Input
                      id="pf-weeks"
                      type="number"
                      min={1}
                      value={timelineWeeks}
                      onChange={(e) => setTimelineWeeks(e.target.value)}
                      placeholder="e.g. 4"
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="02" name="expires_at" htmlFor="pf-expires" />
                  <TerminalFieldWrap>
                    <Input
                      id="pf-expires"
                      type="date"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
              </div>

              {caseStudies.length > 0 && (
                <div className="flex flex-col gap-2">
                  <NumberedFieldLabel index="03" name="case_studies · optional" />
                  <div className="flex flex-col gap-2">
                    {caseStudies.map((cs) => {
                      const checked = selectedCaseStudyIds.includes(cs.id);
                      return (
                        <label
                          key={cs.id}
                          className={`flex items-start gap-3 rounded-md border px-3 py-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-all cursor-pointer ${
                            checked
                              ? "border-primary/60 bg-primary/10 text-primary"
                              : "border-border/60 bg-background/30 text-muted-foreground hover:border-border hover:text-foreground"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCaseStudy(cs.id)}
                            className="mt-0.5 accent-primary"
                          />
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[11px] font-semibold">{cs.title}</span>
                            {cs.result_metric && (
                              <span className="opacity-70">// {cs.result_metric}</span>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border/50 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab(prevTab("terms"))}
                  className={ghostBtnClass}
                >
                  ← $ back
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSave(false)}
                    disabled={isPending}
                    className={ghostBtnClass}
                  >
                    {isPending ? "$ saving..." : "$ save_as_draft"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    disabled={isPending}
                    className={primaryBtnClass}
                  >
                    {isPending ? "$ saving..." : "$ save_and_preview"}
                    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </TerminalCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
