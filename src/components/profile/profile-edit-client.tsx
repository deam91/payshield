"use client";

import { createClient } from "@/lib/supabase/client";
import { canAddSpecialtyTag, canCreateCaseStudy } from "@/lib/tier-limits";
import type { CaseStudy, ProfileDetails, SpecialtyStack, SubscriptionTier } from "@/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CaseStudyCard } from "./case-study-card";
import { CaseStudyForm } from "./case-study-form";
import { ProfileForm } from "./profile-form";
import { SpecialtyStackEditor } from "./specialty-stack-editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusIcon } from "@heroicons/react/16/solid";
import { useState } from "react";
import { SectionLabel, TerminalCard, WindowChrome } from "@/components/shared/terminal";

interface ProfileEditClientProps {
  userId: string;
  tier: SubscriptionTier;
}

// ── Query keys ────────────────────────────────────────────────────────────────
const PROFILE_DETAILS_KEY = ["profile", "details"] as const;
const SPECIALTY_KEY = ["profile", "specialty-stack"] as const;
const CASE_STUDIES_KEY = ["profile", "case-studies"] as const;

async function fetchSpecialtyStack(): Promise<SpecialtyStack[]> {
  const res = await fetch("/api/specialty-stack");
  if (!res.ok) throw new Error("Failed to fetch specialty tags");
  return res.json();
}

async function fetchCaseStudies(): Promise<CaseStudy[]> {
  const res = await fetch("/api/case-studies");
  if (!res.ok) throw new Error("Failed to fetch case studies");
  return res.json();
}

const tabTriggerClass =
  "h-9 flex-none rounded-none border-b-2 border-transparent bg-transparent px-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70 transition-colors hover:text-foreground data-active:border-primary data-active:bg-transparent data-active:text-primary after:hidden";

export function ProfileEditClient({ userId, tier }: ProfileEditClientProps) {
  const qc = useQueryClient();
  const supabase = createClient();

  const [editingCaseStudy, setEditingCaseStudy] = useState<CaseStudy | null>(null);
  const [addingCaseStudy, setAddingCaseStudy] = useState(false);

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: details } = useQuery({
    queryKey: PROFILE_DETAILS_KEY,
    queryFn: async (): Promise<ProfileDetails | null> => {
      const { data } = await supabase
        .from("profile_details")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      return data as ProfileDetails | null;
    },
  });

  const { data: tags = [] } = useQuery({
    queryKey: SPECIALTY_KEY,
    queryFn: fetchSpecialtyStack,
  });

  const { data: caseStudies = [] } = useQuery({
    queryKey: CASE_STUDIES_KEY,
    queryFn: fetchCaseStudies,
  });

  // ── Profile save ──────────────────────────────────────────────────────────
  const saveProfile = useMutation({
    mutationFn: async (data: Partial<ProfileDetails>) => {
      // Handle slug separately via its own endpoint
      const { profile_url_slug, ...rest } = data;

      // Save core profile details via API route (triggers embedding if bio changed)
      const res = await fetch("/api/profile/details", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rest),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to save profile details");
      }

      if (profile_url_slug !== undefined) {
        const res = await fetch("/api/profile/slug", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: profile_url_slug }),
        });
        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error ?? "Failed to save slug");
        }
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROFILE_DETAILS_KEY }),
  });

  // ── Specialty tags ────────────────────────────────────────────────────────
  const addTag = useMutation({
    mutationFn: async ({ tag, category }: { tag: string; category: SpecialtyStack["category"] }) => {
      const res = await fetch("/api/specialty-stack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag, category, display_order: tags.length }),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to add tag");
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: SPECIALTY_KEY }),
  });

  const deleteTag = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/specialty-stack/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to delete tag");
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: SPECIALTY_KEY }),
  });

  // ── Case studies ──────────────────────────────────────────────────────────
  const createCaseStudy = useMutation({
    mutationFn: async (data: Partial<CaseStudy>) => {
      const res = await fetch("/api/case-studies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, display_order: caseStudies.length }),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to create case study");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CASE_STUDIES_KEY });
      setAddingCaseStudy(false);
    },
  });

  const updateCaseStudy = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CaseStudy> }) => {
      const res = await fetch(`/api/case-studies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to update case study");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CASE_STUDIES_KEY });
      setEditingCaseStudy(null);
    },
  });

  const deleteCaseStudy = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/case-studies/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to delete case study");
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CASE_STUDIES_KEY }),
  });

  const atTagLimit = !canAddSpecialtyTag(tier, tags.length);
  const atCaseStudyLimit = !canCreateCaseStudy(tier, caseStudies.length);

  return (
    <Tabs defaultValue="profile" className="flex flex-col gap-6">
      <TabsList
        variant="line"
        className="h-auto w-full justify-start gap-0 rounded-none border-b border-border/60 bg-transparent p-0"
      >
        <TabsTrigger value="profile" className={tabTriggerClass}>
          [ profile ]
        </TabsTrigger>
        <TabsTrigger value="specialty" className={tabTriggerClass}>
          [ specialty ]
        </TabsTrigger>
        <TabsTrigger value="case-studies" className={tabTriggerClass}>
          [ case_studies ]
        </TabsTrigger>
      </TabsList>

      {/* ── Profile tab ───────────────────────────────────────────────────── */}
      <TabsContent value="profile">
        <div className="flex flex-col gap-5">
          <SectionLabel
            code="profile.details"
            description="this information appears on your public profile page"
          />
          <ProfileForm
            initial={details ?? {}}
            onSave={(data) => saveProfile.mutateAsync(data)}
          />
        </div>
      </TabsContent>

      {/* ── Specialty tab ─────────────────────────────────────────────────── */}
      <TabsContent value="specialty">
        <div className="flex flex-col gap-5">
          <SectionLabel
            code="specialty.stack"
            description="skills, industries & service types on your public profile"
            tag={tier === "free" ? `${tags.length}/10` : undefined}
          />
          <SpecialtyStackEditor
            tags={tags}
            onAdd={(tag, category) => addTag.mutateAsync({ tag, category })}
            onDelete={(id) => deleteTag.mutateAsync(id)}
            isAtLimit={atTagLimit}
          />
        </div>
      </TabsContent>

      {/* ── Case studies tab ──────────────────────────────────────────────── */}
      <TabsContent value="case-studies">
        <div className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <SectionLabel
              code="case_studies"
              description="showcase your best work with outcomes clients care about"
              tag={tier === "free" ? `${caseStudies.length}/2` : undefined}
            />
            {!addingCaseStudy && !editingCaseStudy && (
              <button
                type="button"
                onClick={() => setAddingCaseStudy(true)}
                disabled={atCaseStudyLimit && caseStudies.length > 0}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
              >
                <PlusIcon className="size-3 text-primary/70" />
                $ add_case_study
              </button>
            )}
          </div>

          {addingCaseStudy && (
            <CaseStudyForm
              isAtLimit={atCaseStudyLimit}
              onSave={(data) => createCaseStudy.mutateAsync(data)}
              onCancel={() => setAddingCaseStudy(false)}
            />
          )}

          {caseStudies.length === 0 && !addingCaseStudy && (
            <TerminalCard>
              <WindowChrome title="~/payshield/profile/case-studies" tag="empty" />
              <div className="p-8 text-center font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
                <span className="text-primary/60">$</span> no_case_studies_yet
                <span className="mt-2 block text-[10px] text-muted-foreground/60">
                  // add one to showcase your work
                </span>
              </div>
            </TerminalCard>
          )}

          <div className="flex flex-col gap-4">
            {caseStudies.map((cs, i) =>
              editingCaseStudy?.id === cs.id ? (
                <CaseStudyForm
                  key={cs.id}
                  initial={cs}
                  onSave={(data) => updateCaseStudy.mutateAsync({ id: cs.id, data })}
                  onCancel={() => setEditingCaseStudy(null)}
                />
              ) : (
                <CaseStudyCard
                  key={cs.id}
                  index={i + 1}
                  caseStudy={cs}
                  onEdit={(c) => setEditingCaseStudy(c)}
                  onDelete={(id) => deleteCaseStudy.mutateAsync(id)}
                />
              )
            )}
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
