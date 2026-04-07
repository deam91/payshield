"use client";

import { Input } from "@/components/ui/input";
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
import { toast } from "sonner";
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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
      toast.success("Profile saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TerminalCard className="max-w-3xl">
      <WindowChrome title="~/payshield/profile/details.edit" live />
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
        {/* 01 — Bio */}
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="01" name="bio" htmlFor="pf-bio" />
          <TerminalTextareaWrap>
            <Textarea
              id="pf-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="describe your expertise, background, and what you bring to projects…"
              rows={4}
              className={terminalTextareaClass}
            />
          </TerminalTextareaWrap>
        </div>

        {/* 02 — Availability / 03 — Available from */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="02" name="availability" htmlFor="pf-availability" />
            <TerminalFieldWrap>
              <Select
                value={availability}
                onValueChange={(v) => {
                  if (v) setAvailability(v as ProfileDetails["availability_status"]);
                }}
              >
                <SelectTrigger id="pf-availability" className={`w-full ${terminalSelectTriggerClass}`}>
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
            </TerminalFieldWrap>
          </div>

          {availability === "booked" && (
            <div className="flex flex-col gap-1.5">
              <NumberedFieldLabel index="03" name="available_from" htmlFor="pf-until" />
              <TerminalFieldWrap>
                <Input
                  id="pf-until"
                  type="date"
                  value={availableUntil}
                  onChange={(e) => setAvailableUntil(e.target.value)}
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
          )}
        </div>

        {/* 04 — Hourly rate */}
        <div className="flex flex-col gap-2">
          <NumberedFieldLabel index="04" name="hourly_rate · usd" />
          <div className="grid gap-3 sm:grid-cols-2">
            <TerminalFieldWrap>
              <Input
                id="pf-rate-min"
                type="number"
                min={0}
                value={rateMin}
                onChange={(e) => setRateMin(e.target.value)}
                placeholder="min — e.g. 80"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
            <TerminalFieldWrap>
              <Input
                id="pf-rate-max"
                type="number"
                min={0}
                value={rateMax}
                onChange={(e) => setRateMax(e.target.value)}
                placeholder="max — e.g. 150"
                className={terminalInputClass}
              />
            </TerminalFieldWrap>
          </div>
          <label
            htmlFor="pf-show-rate"
            className="mt-4 flex cursor-pointer items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/90 hover:text-foreground"
          >
            <input
              id="pf-show-rate"
              type="checkbox"
              checked={showRate}
              onChange={(e) => setShowRate(e.target.checked)}
              className="sr-only"
            />
            <span>
              <span className="text-primary/90">[{showRate ? "x" : " "}]</span> show_rate_on_public_profile
            </span>
          </label>
        </div>

        {/* 05 — Timezone / 06 — Languages */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="05" name="timezone" htmlFor="pf-timezone" />
            <TerminalFieldWrap>
              <Select value={timezone} onValueChange={(v) => setTimezone(v ?? "")}>
                <SelectTrigger id="pf-timezone" className={`w-full ${terminalSelectTriggerClass}`}>
                  <SelectValue placeholder="select timezone">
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
            </TerminalFieldWrap>
          </div>
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="06" name="languages" />
            <TerminalFieldWrap>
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
                <SelectTrigger className={`w-full ${terminalSelectTriggerClass}`}>
                  <SelectValue placeholder="select languages">
                    {languages || "select languages"}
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
            </TerminalFieldWrap>
          </div>
        </div>

        {/* 07 — Slug */}
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="07" name="profile_url_slug" htmlFor="pf-slug" />
          <div className="flex items-stretch">
            <span className="inline-flex items-center rounded-l-md border border-r-0 border-border/60 bg-background/60 px-2.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70 select-none">
              payshield.app/
            </span>
            <TerminalFieldWrap className="flex-1">
              <Input
                id="pf-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="your-name"
                minLength={3}
                maxLength={30}
                className={`${terminalInputClass} rounded-l-none`}
              />
            </TerminalFieldWrap>
          </div>
          <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // 3–30 chars · lowercase · digits · hyphens
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "$ saving..." : "$ save_profile"}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>
      </form>
    </TerminalCard>
  );
}
