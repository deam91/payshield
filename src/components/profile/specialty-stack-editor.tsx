"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { SpecialtyStack } from "@/types";
import { LockClosedIcon, XMarkIcon } from "@heroicons/react/16/solid";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import {
  TerminalCard,
  TerminalFieldWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
} from "@/components/shared/terminal";

interface SpecialtyStackEditorProps {
  tags: SpecialtyStack[];
  onAdd: (tag: string, category: SpecialtyStack["category"]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isAtLimit?: boolean;
}

const CATEGORY_PREFIX: Record<SpecialtyStack["category"], string> = {
  tech: "#tech",
  industry: "#industry",
  "service-type": "#service",
};

const CATEGORY_TONE: Record<SpecialtyStack["category"], string> = {
  tech: "border-l-primary/70 text-primary",
  industry: "border-l-tertiary/70 text-tertiary",
  "service-type": "border-l-amber-500/70 text-amber-500",
};

const CATEGORY_OPTIONS: Record<SpecialtyStack["category"], string[]> = {
  tech: ["React", "Next.js", "Node.js", "TypeScript", "Python", "Go", "Rust", "Swift", "Kotlin", "Flutter", "React Native", "Vue.js", "Angular", "Django", "Rails", "Laravel", "AWS", "Azure", "GCP", "Docker", "Kubernetes", "PostgreSQL", "MongoDB", "Redis", "GraphQL", "REST API", "Figma", "Tailwind CSS"],
  industry: ["Healthcare", "Finance", "E-commerce", "Education", "Real Estate", "SaaS", "Fintech", "Media", "Travel", "Logistics", "Legal", "Insurance", "Government", "Non-profit", "Crypto/Web3", "AI/ML", "Gaming", "Food & Beverage"],
  "service-type": ["Web Development", "Mobile Development", "UI/UX Design", "Branding", "Copywriting", "SEO", "DevOps", "Cloud Architecture", "Data Engineering", "Machine Learning", "QA Testing", "Technical Writing", "Product Management", "Consulting", "Staff Augmentation"],
};

export function SpecialtyStackEditor({
  tags,
  onAdd,
  onDelete,
  isAtLimit = false,
}: SpecialtyStackEditorProps) {
  const [newTag, setNewTag] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [newCategory, setNewCategory] = useState<SpecialtyStack["category"]>("tech");
  const [adding, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const tagToAdd = newTag === "__custom" ? customTag.trim() : newTag.trim();
    if (!tagToAdd || isAtLimit) return;
    setSaving(true);
    try {
      await onAdd(tagToAdd, newCategory);
      setNewTag("");
      setCustomTag("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add tag");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <TerminalCard className="max-w-3xl">
      <WindowChrome title="~/payshield/profile/specialty.stack" tag={`${tags.length} tags`} />
      <div className="flex flex-col gap-5 p-5">
        {/* Existing tags */}
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <span
                key={t.id}
                className={cn(
                  "group/tag inline-flex items-center gap-2 rounded-sm border border-border/60 border-l-2 bg-background/40 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest",
                  CATEGORY_TONE[t.category]
                )}
              >
                <span className="opacity-60">{CATEGORY_PREFIX[t.category]}</span>
                <span className="text-foreground">{t.tag.toLowerCase()}</span>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  disabled={deletingId === t.id}
                  aria-label={`Remove ${t.tag}`}
                  className="text-muted-foreground/60 opacity-0 transition-opacity hover:text-destructive group-hover/tag:opacity-100"
                >
                  <XMarkIcon className="size-3" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
            <span className="text-primary/60">$</span> no_tags_yet
            <span className="mt-1 block text-[10px] text-muted-foreground/60">
              // add your first specialty below
            </span>
          </p>
        )}

        {/* Add new tag */}
        {isAtLimit ? (
          <div className="flex items-start gap-2.5 rounded-md border border-dashed border-border/60 bg-background/30 px-3 py-2.5">
            <LockClosedIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <div className="flex-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
              <span className="text-destructive/80">// tag_limit_reached</span>
              <span className="mt-0.5 block text-muted-foreground/60">
                free plan caps at 3 tags
              </span>
              <Link
                href="/upgrade?from=specialty_limit"
                className="glow-primary mt-2 inline-flex items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary transition-all hover:border-primary/60 hover:bg-primary/15"
              >
                $ upgrade_to_pro
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleAdd}
            className="flex flex-col gap-3 border-t border-dashed border-border/50 pt-4 sm:flex-row sm:items-end"
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <label
                htmlFor="new-tag"
                className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70"
              >
                <span className="text-primary/60">$</span> new_tag
              </label>
              <TerminalFieldWrap>
                <Select
                  value={newTag}
                  onValueChange={(v) => {
                    setNewTag(v ?? "");
                    if (v !== "__custom") setCustomTag("");
                  }}
                >
                  <SelectTrigger id="new-tag" className={`w-full ${terminalSelectTriggerClass}`}>
                    <SelectValue placeholder="select a tag">
                      {newTag === "__custom" ? customTag || "custom..." : newTag || undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS[newCategory]
                      .filter((opt) => !tags.some((t) => t.tag === opt && t.category === newCategory))
                      .map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    <SelectItem value="__custom">Custom...</SelectItem>
                  </SelectContent>
                </Select>
              </TerminalFieldWrap>
              {newTag === "__custom" && (
                <TerminalFieldWrap className="mt-1">
                  <Input
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    placeholder="enter custom tag"
                    maxLength={40}
                    className={terminalInputClass}
                  />
                </TerminalFieldWrap>
              )}
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-44">
              <label
                htmlFor="new-category"
                className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70"
              >
                <span className="text-primary/60">$</span> category
              </label>
              <TerminalFieldWrap>
                <Select
                  value={newCategory}
                  onValueChange={(v) => {
                    if (v) setNewCategory(v as SpecialtyStack["category"]);
                  }}
                >
                  <SelectTrigger id="new-category" className={terminalSelectTriggerClass}>
                    <SelectValue>
                      {{ tech: "tech", industry: "industry", "service-type": "service" }[newCategory] ?? newCategory}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tech">Tech</SelectItem>
                    <SelectItem value="industry">Industry</SelectItem>
                    <SelectItem value="service-type">Service type</SelectItem>
                  </SelectContent>
                </Select>
              </TerminalFieldWrap>
            </div>
            <button
              type="submit"
              disabled={adding || !newTag || (newTag === "__custom" && !customTag.trim())}
              className="group inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              {adding ? "$ adding..." : "$ add"}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
          </form>
        )}
      </div>
    </TerminalCard>
  );
}
