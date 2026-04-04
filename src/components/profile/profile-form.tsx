"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ProfileDetails } from "@/types";
import { useState } from "react";

interface ProfileFormProps {
  initial: Partial<ProfileDetails>;
  onSave: (data: Partial<ProfileDetails>) => Promise<void>;
}

const AVAILABILITY_LABELS: Record<ProfileDetails["availability_status"], string> = {
  open: "Open to work",
  booked: "Currently booked",
  unavailable: "Not available",
};

const TIMEZONES = [
  { group: "Americas", zones: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Anchorage", "America/Toronto", "America/Vancouver", "America/Mexico_City", "America/Bogota", "America/Lima", "America/Sao_Paulo", "America/Buenos_Aires", "America/Santiago"] },
  { group: "Europe", zones: ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Rome", "Europe/Amsterdam", "Europe/Brussels", "Europe/Zurich", "Europe/Vienna", "Europe/Warsaw", "Europe/Prague", "Europe/Stockholm", "Europe/Helsinki", "Europe/Athens", "Europe/Bucharest", "Europe/Moscow", "Europe/Istanbul"] },
  { group: "Asia & Pacific", zones: ["Asia/Dubai", "Asia/Kolkata", "Asia/Bangkok", "Asia/Singapore", "Asia/Hong_Kong", "Asia/Shanghai", "Asia/Tokyo", "Asia/Seoul", "Asia/Jakarta", "Asia/Manila", "Australia/Sydney", "Australia/Melbourne", "Pacific/Auckland"] },
  { group: "Africa", zones: ["Africa/Cairo", "Africa/Lagos", "Africa/Johannesburg", "Africa/Nairobi", "Africa/Casablanca"] },
];

const COMMON_LANGUAGES = [
  "English", "Spanish", "French", "German", "Italian", "Portuguese", "Dutch",
  "Russian", "Chinese", "Japanese", "Korean", "Arabic", "Hindi", "Turkish",
  "Polish", "Swedish", "Norwegian", "Danish", "Finnish", "Greek", "Czech",
  "Romanian", "Hungarian", "Thai", "Vietnamese", "Indonesian", "Malay",
  "Hebrew", "Ukrainian", "Filipino",
];

export function ProfileForm({ initial, onSave }: ProfileFormProps) {
  const [bio, setBio] = useState(initial.bio ?? "");
  const [timezone, setTimezone] = useState(initial.timezone ?? "");
  const [languages, setLanguages] = useState((initial.languages ?? []).join(", "));
  const [availability, setAvailability] = useState<ProfileDetails["availability_status"]>(
    initial.availability_status ?? "open"
  );
  const [availableUntil, setAvailableUntil] = useState(initial.available_until ?? "");
  const [rateMin, setRateMin] = useState(initial.rate_min?.toString() ?? "");
  const [rateMax, setRateMax] = useState(initial.rate_max?.toString() ?? "");
  const [showRate, setShowRate] = useState(initial.show_rate ?? false);
  const [slug, setSlug] = useState(initial.profile_url_slug ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSaving(true);
    try {
      await onSave({
        bio: bio || null,
        timezone: timezone || null,
        languages: languages
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean),
        availability_status: availability,
        available_until: availableUntil || null,
        rate_min: rateMin ? Number(rateMin) : null,
        rate_max: rateMax ? Number(rateMax) : null,
        show_rate: showRate,
        profile_url_slug: slug || null,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-2xl">
      {/* Bio */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pf-bio">Bio</Label>
        <Textarea
          id="pf-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Describe your expertise, background, and what you bring to projects…"
          rows={4}
        />
      </div>

      {/* Availability */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pf-availability">Availability status</Label>
          <Select
            value={availability}
            onValueChange={(v) => {
              if (v) setAvailability(v as ProfileDetails["availability_status"]);
            }}
          >
            <SelectTrigger id="pf-availability" className="w-full">
              <SelectValue>
                {AVAILABILITY_LABELS[availability] ?? availability}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Open to work</SelectItem>
              <SelectItem value="booked">Currently booked</SelectItem>
              <SelectItem value="unavailable">Not available</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {availability === "booked" && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pf-until">Available from</Label>
            <Input
              id="pf-until"
              type="date"
              value={availableUntil}
              onChange={(e) => setAvailableUntil(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Rate */}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Hourly rate (USD)
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pf-rate-min">Min rate</Label>
            <Input
              id="pf-rate-min"
              type="number"
              min={0}
              value={rateMin}
              onChange={(e) => setRateMin(e.target.value)}
              placeholder="e.g. 80"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pf-rate-max">Max rate</Label>
            <Input
              id="pf-rate-max"
              type="number"
              min={0}
              value={rateMax}
              onChange={(e) => setRateMax(e.target.value)}
              placeholder="e.g. 150"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="pf-show-rate"
            type="checkbox"
            checked={showRate}
            onChange={(e) => setShowRate(e.target.checked)}
            className="size-4 rounded border-border accent-primary"
          />
          <Label htmlFor="pf-show-rate" className="cursor-pointer font-normal">
            Show rate on public profile
          </Label>
        </div>
      </div>

      {/* Timezone & Languages */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pf-timezone">Timezone</Label>
          <Select value={timezone} onValueChange={(v) => setTimezone(v ?? "")}>
            <SelectTrigger id="pf-timezone" className="w-full">
              <SelectValue placeholder="Select timezone">
                {timezone ? timezone.replace(/_/g, " ") : undefined}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((group) => (
                <SelectGroup key={group.group}>
                  <SelectLabel>{group.group}</SelectLabel>
                  {group.zones.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Languages</Label>
          <Select
            value="_multi"
            onValueChange={(lang) => {
              if (!lang || lang === "_multi") return;
              const current = languages.split(",").map((l) => l.trim()).filter(Boolean);
              if (current.includes(lang)) {
                setLanguages(current.filter((l) => l !== lang).join(", "));
              } else {
                setLanguages([...current, lang].join(", "));
              }
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select languages">
                {languages || "Select languages"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {COMMON_LANGUAGES.map((lang) => {
                const selected = languages.split(",").map((l) => l.trim()).includes(lang);
                return (
                  <SelectItem key={lang} value={lang}>
                    <span className={selected ? "font-semibold" : ""}>{selected ? `\u2713 ${lang}` : lang}</span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Profile slug */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pf-slug">Profile URL slug</Label>
        <div className="flex items-center gap-0">
          <span className="inline-flex h-8 items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground select-none">
            payshield.app/
          </span>
          <Input
            id="pf-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            placeholder="your-name"
            className="rounded-l-none"
            minLength={3}
            maxLength={30}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          3–30 characters, lowercase letters, numbers, and hyphens only.
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-tertiary">Profile saved.</p>}

      <div className="flex justify-end pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
