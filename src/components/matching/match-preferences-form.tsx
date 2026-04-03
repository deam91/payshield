"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MatchPreferences } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const COMMON_INDUSTRIES = [
  "Fintech",
  "E-commerce",
  "SaaS",
  "Healthcare",
  "Education",
  "Media",
  "Legal",
  "Real Estate",
  "Marketing",
  "Logistics",
];

const PROJECT_SIZES = [
  { value: "small", label: "Small (<€1k)" },
  { value: "medium", label: "Medium (€1k–10k)" },
  { value: "large", label: "Large (>€10k)" },
];

const COMMON_TIMEZONES = [
  "UTC",
  "UTC-5 (EST)",
  "UTC-8 (PST)",
  "UTC+1 (CET)",
  "UTC+2 (EET)",
  "UTC+3 (MSK)",
  "UTC+5:30 (IST)",
  "UTC+8 (SGT)",
  "UTC+9 (JST)",
  "UTC+10 (AEST)",
];

function TagInput({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  function toggle(val: string) {
    if (selected.includes(val)) {
      onChange(selected.filter((v) => v !== val));
    } else {
      onChange([...selected, val]);
    }
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={cn(
              "text-xs font-medium px-3 py-1.5 rounded-full border transition-colors",
              selected.includes(opt)
                ? "bg-primary-container text-on-primary-container border-primary/30"
                : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MatchPreferencesForm() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<MatchPreferences | null>(null);

  // Local state
  const [industries, setIndustries] = useState<string[]>([]);
  const [minBudget, setMinBudget] = useState<string>("");
  const [projectSizes, setProjectSizes] = useState<string[]>([]);
  const [timezones, setTimezones] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/match-preferences")
      .then((r) => r.json())
      .then((data: MatchPreferences) => {
        setPrefs(data);
        setIndustries(data.pref_industries ?? []);
        setMinBudget(data.pref_min_budget != null ? String(data.pref_min_budget) : "");
        setProjectSizes(data.pref_project_sizes ?? []);
        setTimezones(data.pref_timezones ?? []);
      })
      .catch(() => toast.error("Failed to load preferences"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/match-preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pref_industries: industries,
          pref_min_budget: minBudget !== "" ? Number(minBudget) : null,
          pref_project_sizes: projectSizes,
          pref_timezones: timezones,
        }),
      });
      if (!res.ok) throw new Error("Failed to save preferences");
      const updated: MatchPreferences = await res.json();
      setPrefs(updated);
      toast.success("Matching preferences saved");
    } catch {
      toast.error("Failed to save preferences");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-4 bg-muted rounded w-1/3" />
        <div className="h-8 bg-muted rounded" />
        <div className="h-4 bg-muted rounded w-1/4 mt-4" />
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-7 w-20 bg-muted rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!prefs) return null;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <TagInput
        label="Preferred Industries"
        options={COMMON_INDUSTRIES}
        selected={industries}
        onChange={setIndustries}
      />

      <div className="space-y-2">
        <Label htmlFor="minBudget">Minimum Project Budget (€)</Label>
        <Input
          id="minBudget"
          type="number"
          min="0"
          step="100"
          value={minBudget}
          onChange={(e) => setMinBudget(e.target.value)}
          placeholder="e.g. 1000"
          className="max-w-48"
        />
        <p className="text-xs text-muted-foreground">
          Only show projects at or above this budget.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Project Sizes</Label>
        <div className="flex flex-col gap-2">
          {PROJECT_SIZES.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={projectSizes.includes(value)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setProjectSizes([...projectSizes, value]);
                  } else {
                    setProjectSizes(projectSizes.filter((s) => s !== value));
                  }
                }}
                className="size-4 rounded border-border accent-primary"
              />
              <span className="text-sm text-foreground">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <TagInput
        label="Preferred Timezones"
        options={COMMON_TIMEZONES}
        selected={timezones}
        onChange={setTimezones}
      />

      <Button
        type="submit"
        className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
        disabled={saving}
      >
        {saving ? "Saving..." : "Save Preferences"}
      </Button>
    </form>
  );
}
