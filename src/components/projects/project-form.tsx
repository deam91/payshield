"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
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
import type { Client, Project } from "@/types";
import { toast } from "sonner";

interface ProjectFormProps {
  clients: Client[];
  project?: Project;
  onSuccess?: (projectId: string) => void;
}

const TAB_VALUES = ["basics", "billing"] as const;
type TabValue = (typeof TAB_VALUES)[number];

const TAB_NUMBERS: Record<TabValue, string> = {
  basics: "01",
  billing: "02",
};

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

const sectionBodyClass = "flex flex-col gap-5 p-5";

export function ProjectForm({ clients, project, onSuccess }: ProjectFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<TabValue>("basics");
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState(project?.name ?? "");
  const [clientId, setClientId] = useState(project?.client_id ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [rateType, setRateType] = useState<"hourly" | "fixed">(
    project?.rate_type ?? "hourly"
  );
  const [hourlyRate, setHourlyRate] = useState(
    project?.hourly_rate != null ? String(project.hourly_rate) : ""
  );
  const [budget, setBudget] = useState(
    project?.budget != null ? String(project.budget) : ""
  );

  const isEdit = !!project;

  async function save() {
    if (!name.trim()) {
      toast.error("Project name is required");
      setActiveTab("basics");
      return;
    }
    setLoading(true);

    const values = {
      name: name.trim(),
      client_id: clientId || null,
      description: description.trim() || null,
      rate_type: rateType,
      hourly_rate:
        rateType === "hourly" ? parseFloat(hourlyRate) || null : null,
      budget: rateType === "fixed" ? parseFloat(budget) || null : null,
    };

    if (isEdit) {
      const { error: updateError } = await supabase
        .from("projects")
        .update(values)
        .eq("id", project.id);

      if (updateError) {
        toast.error(updateError.message);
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
        toast.error("Not authenticated");
        setLoading(false);
        return;
      }

      const { data, error: insertError } = await supabase
        .from("projects")
        .insert({ ...values, user_id: user.id })
        .select("id")
        .single();

      if (insertError || !data) {
        toast.error(insertError?.message ?? "Failed to create project");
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

  function NavRow({
    onBack,
    onContinue,
    continueLabel = "continue",
    showBack = true,
    isFinal = false,
  }: {
    onBack?: () => void;
    onContinue: () => void;
    continueLabel?: string;
    showBack?: boolean;
    isFinal?: boolean;
  }) {
    return (
      <div className="flex items-center justify-between gap-2 border-t border-dashed border-border/50 pt-4">
        {showBack ? (
          <button type="button" onClick={onBack} className={ghostBtnClass}>
            ← $ back
          </button>
        ) : (
          <button
            type="button"
            onClick={() => router.push("/projects")}
            className={ghostBtnClass}
          >
            ← $ cancel
          </button>
        )}
        <button
          type="button"
          onClick={onContinue}
          disabled={isFinal && loading}
          className={primaryBtnClass}
        >
          $ {isFinal && loading ? "saving..." : continueLabel}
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

  const submitLabel = isEdit ? "update_project" : "save_project";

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

        {/* ── Tab 1: Basics ─────────────────────────────────── */}
        <TabsContent value="basics" className="mt-4">
          <TerminalCard>
            <WindowChrome
              title={`~/projects/${isEdit ? "edit" : "new"}/01.basics`}
              tag="meta"
              tagTone="primary"
            />
            <div className={sectionBodyClass}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="01" name="project_name" htmlFor="pf-name" />
                  <TerminalFieldWrap>
                    <Input
                      id="pf-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. website_redesign"
                      required
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="02" name="client" htmlFor="pf-client" />
                  <TerminalFieldWrap>
                    <Select
                      value={clientId}
                      onValueChange={(v) => setClientId(v ?? "")}
                    >
                      <SelectTrigger
                        id="pf-client"
                        className={cn(terminalSelectTriggerClass, "w-full")}
                      >
                        <SelectValue placeholder="no_client">
                          {clientId
                            ? clients.find((c) => c.id === clientId)?.name
                            : undefined}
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
                  </TerminalFieldWrap>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="03" name="description" htmlFor="pf-desc" />
                <TerminalTextareaWrap>
                  <Textarea
                    id="pf-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="brief project description..."
                    rows={4}
                    className={terminalTextareaClass}
                  />
                </TerminalTextareaWrap>
              </div>

              <NavRow
                showBack={false}
                onContinue={() => setActiveTab(nextTab(activeTab))}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 2: Billing ────────────────────────────────── */}
        <TabsContent value="billing" className="mt-4">
          <TerminalCard>
            <WindowChrome
              title={`~/projects/${isEdit ? "edit" : "new"}/02.billing`}
              tag="rate"
              tagTone="primary"
            />
            <div className={sectionBodyClass}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="04" name="rate_type" htmlFor="pf-rate-type" />
                  <TerminalFieldWrap>
                    <Select
                      value={rateType}
                      onValueChange={(v) => {
                        if (v === "hourly" || v === "fixed") setRateType(v);
                      }}
                    >
                      <SelectTrigger
                        id="pf-rate-type"
                        className={cn(terminalSelectTriggerClass, "w-full")}
                      >
                        <SelectValue>
                          {rateType === "hourly" ? "hourly" : "fixed_price"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="fixed">Fixed Price</SelectItem>
                      </SelectContent>
                    </Select>
                  </TerminalFieldWrap>
                </div>

                {rateType === "hourly" ? (
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel
                      index="05"
                      name="hourly_rate"
                      htmlFor="pf-hourly"
                    />
                    <TerminalFieldWrap>
                      <Input
                        id="pf-hourly"
                        type="number"
                        min="0"
                        step="0.01"
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        placeholder="0.00"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel
                      index="05"
                      name="total_budget"
                      htmlFor="pf-budget"
                    />
                    <TerminalFieldWrap>
                      <Input
                        id="pf-budget"
                        type="number"
                        min="0"
                        step="0.01"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        placeholder="0.00"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                )}
              </div>

              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // {rateType === "hourly"
                  ? "billed per hour · track time to generate invoices"
                  : "fixed price · milestones drive billing"}
              </p>

              <NavRow
                onBack={() => setActiveTab(prevTab(activeTab))}
                onContinue={save}
                continueLabel={loading ? "saving..." : submitLabel}
                isFinal
              />
            </div>
          </TerminalCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
