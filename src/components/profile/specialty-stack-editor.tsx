"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SpecialtyStack } from "@/types";
import { LockClosedIcon, XMarkIcon } from "@heroicons/react/16/solid";
import { useState } from "react";

interface SpecialtyStackEditorProps {
  tags: SpecialtyStack[];
  onAdd: (tag: string, category: SpecialtyStack["category"]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isAtLimit?: boolean;
}

const CATEGORY_LABELS: Record<SpecialtyStack["category"], string> = {
  tech: "Tech",
  industry: "Industry",
  "service-type": "Service",
};

const CATEGORY_COLORS: Record<SpecialtyStack["category"], string> = {
  tech: "bg-primary/10 text-primary",
  industry: "bg-tertiary/15 text-tertiary",
  "service-type": "bg-muted text-muted-foreground",
};

export function SpecialtyStackEditor({
  tags,
  onAdd,
  onDelete,
  isAtLimit = false,
}: SpecialtyStackEditorProps) {
  const [newTag, setNewTag] = useState("");
  const [newCategory, setNewCategory] = useState<SpecialtyStack["category"]>("tech");
  const [adding, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newTag.trim() || isAtLimit) return;
    setError(null);
    setSaving(true);
    try {
      await onAdd(newTag.trim(), newCategory);
      setNewTag("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add tag");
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
    <div className="flex flex-col gap-4">
      {/* Existing tags */}
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <span
              key={t.id}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${CATEGORY_COLORS[t.category]}`}
            >
              <span className="text-[10px] font-bold uppercase opacity-60">
                {CATEGORY_LABELS[t.category]}
              </span>
              {t.tag}
              <button
                type="button"
                onClick={() => handleDelete(t.id)}
                disabled={deletingId === t.id}
                aria-label={`Remove ${t.tag}`}
                className="ml-0.5 opacity-60 hover:opacity-100 transition-opacity"
              >
                <XMarkIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No tags yet. Add your first specialty below.</p>
      )}

      {/* Add new tag */}
      {isAtLimit ? (
        <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-surface-low px-4 py-3">
          <LockClosedIcon className="size-4 text-muted-foreground shrink-0" />
          <p className="text-sm text-muted-foreground">
            Free plan limit reached (10 tags).{" "}
            <a href="/upgrade" className="text-primary underline-offset-2 hover:underline">
              Upgrade to Pro
            </a>{" "}
            to add unlimited tags.
          </p>
        </div>
      ) : (
        <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1.5 flex-1">
            <Label htmlFor="new-tag">Add tag</Label>
            <Input
              id="new-tag"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="e.g. React, SaaS, Branding"
              maxLength={40}
            />
          </div>
          <div className="flex flex-col gap-1.5 w-40">
            <Label htmlFor="new-category">Category</Label>
            <Select
              value={newCategory}
              onValueChange={(v) => { if (v) setNewCategory(v as SpecialtyStack["category"]); }}
            >
              <SelectTrigger id="new-category">
                <SelectValue>
                  {(v: string) => ({ tech: "Tech", industry: "Industry", "service-type": "Service type" })[v] ?? v}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tech">Tech</SelectItem>
                <SelectItem value="industry">Industry</SelectItem>
                <SelectItem value="service-type">Service type</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={adding || !newTag.trim()} className="shrink-0">
            {adding ? "Adding…" : "Add tag"}
          </Button>
        </form>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
