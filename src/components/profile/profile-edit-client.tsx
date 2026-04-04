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
import { Button } from "@/components/ui/button";
import { PlusIcon } from "@heroicons/react/16/solid";
import { useState } from "react";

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
      <TabsList variant="line">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="specialty">Specialty</TabsTrigger>
        <TabsTrigger value="case-studies">Case Studies</TabsTrigger>
      </TabsList>

      {/* ── Profile tab ───────────────────────────────────────────────────── */}
      <TabsContent value="profile">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
              Profile details
            </p>
            <p className="text-sm text-muted-foreground">
              This information appears on your public profile page.
            </p>
          </div>
          <ProfileForm
            initial={details ?? {}}
            onSave={(data) => saveProfile.mutateAsync(data)}
          />
        </div>
      </TabsContent>

      {/* ── Specialty tab ─────────────────────────────────────────────────── */}
      <TabsContent value="specialty">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
              Specialty stack
            </p>
            <p className="text-sm text-muted-foreground">
              Tags that describe your skills, industries, and service types.
              {tier === "free" && ` Free plan: ${tags.length}/10 tags.`}
            </p>
          </div>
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
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
                Case studies
              </p>
              <p className="text-sm text-muted-foreground">
                Showcase your best work with outcomes clients care about.
                {tier === "free" && ` Free plan: ${caseStudies.length}/2 case studies.`}
              </p>
            </div>
            {!addingCaseStudy && !editingCaseStudy && (
              <Button
                size="sm"
                onClick={() => setAddingCaseStudy(true)}
                disabled={atCaseStudyLimit && caseStudies.length > 0}
              >
                <PlusIcon className="size-3.5" />
                Add case study
              </Button>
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
            <div className="bg-surface-low rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">
                No case studies yet. Add one to showcase your work.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-4">
            {caseStudies.map((cs) =>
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
