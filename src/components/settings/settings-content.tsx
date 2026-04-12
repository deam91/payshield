"use client";

import {
  NumberedFieldLabel,
  TerminalCard,
  TerminalFieldWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
} from "@/components/shared/terminal";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchCurrentProfile } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AiAssistantSection } from "./ai-assistant-section";

interface SettingsContentProps {
  userId: string;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

const pillBase =
  "inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest";

export function SettingsContent({ userId }: SettingsContentProps) {
  const supabase = createClient();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const businessPhotoInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [businessPhotoUploading, setBusinessPhotoUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState<string | undefined>();
  const [businessName, setBusinessName] = useState<string | undefined>();
  const [addressLine1, setAddressLine1] = useState<string | undefined>();
  const [addressLine2, setAddressLine2] = useState<string | undefined>();
  const [country, setCountry] = useState<string | undefined>();
  const [phone, setPhone] = useState<string | undefined>();
  const [taxId, setTaxId] = useState<string | undefined>();
  const [lateFeeType, setLateFeeType] = useState<"flat" | "percentage" | undefined>();
  const [lateFeeValue, setLateFeeValue] = useState<string | undefined>();
  const [lateFeeGraceDays, setLateFeeGraceDays] = useState<string | undefined>();
  const [latePaymentLimitDays, setLatePaymentLimitDays] = useState<string | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  }, [profile]);

  if (!profile) return null;

  // Use local state if set, otherwise fall back to profile values
  const currentDisplayName = displayName ?? profile.display_name ?? "";
  const currentBusinessName = businessName ?? profile.business_name ?? "";
  const currentAddressLine1 = addressLine1 ?? profile.address_line1 ?? "";
  const currentAddressLine2 = addressLine2 ?? profile.address_line2 ?? "";
  const currentCountry = country ?? profile.country ?? "";
  const currentPhone = phone ?? profile.phone ?? "";
  const currentTaxId = taxId ?? profile.tax_id ?? "";
  const currentLateFeeType = lateFeeType ?? profile.late_fee_type ?? "percentage";
  const currentLateFeeValue = lateFeeValue ?? String(profile.late_fee_value ?? 5);
  const currentLateFeeGraceDays = lateFeeGraceDays ?? String(profile.late_fee_grace_days ?? 7);
  const currentLatePaymentLimitDays = latePaymentLimitDays ?? String(profile.late_payment_limit_days ?? 14);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarUploading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const ext = file.name.split(".").pop();
      const path = `${user.id}/avatar.${ext}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(uploadData.path);

      const res = await fetch("/api/settings/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logo_url: publicUrl }),
      });
      if (!res.ok) throw new Error("Failed to update avatar");

      await queryClient.invalidateQueries({ queryKey: queryKeys.profiles.all });
      toast.success("Avatar updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload avatar");
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function handleBusinessPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusinessPhotoUploading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const ext = file.name.split(".").pop();
      const path = `${user.id}/business-photo.${ext}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(uploadData.path);

      const res = await fetch("/api/settings/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ business_photo_url: publicUrl }),
      });
      if (!res.ok) throw new Error("Failed to update business photo");

      await queryClient.invalidateQueries({ queryKey: queryKeys.profiles.all });
      toast.success("Business photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload business photo");
    } finally {
      setBusinessPhotoUploading(false);
      if (businessPhotoInputRef.current) businessPhotoInputRef.current.value = "";
    }
  }

  function validateLateFeeFields(): boolean {
    const newErrors: Record<string, string> = {};
    const graceDays = Number(currentLateFeeGraceDays);
    const feeValue = Number(currentLateFeeValue);

    if (!Number.isInteger(graceDays) || graceDays < 1 || graceDays > 90) {
      newErrors.lateFeeGraceDays = "Grace days must be a whole number between 1 and 90";
    }
    if (isNaN(feeValue) || feeValue < 0) {
      newErrors.lateFeeValue = "Fee value must be non-negative";
    }
    if (currentLateFeeType === "percentage" && feeValue > 100) {
      newErrors.lateFeeValue = "Percentage cannot exceed 100%";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!validateLateFeeFields()) return;

    setSaving(true);
    try {
      const res = await fetch("/api/settings/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: currentDisplayName,
          business_name: currentBusinessName,
          address_line1: currentAddressLine1,
          address_line2: currentAddressLine2,
          country: currentCountry,
          phone: currentPhone,
          tax_id: currentTaxId,
          late_fee_type: currentLateFeeType,
          late_fee_value: Number(currentLateFeeValue),
          late_fee_grace_days: Number(currentLateFeeGraceDays),
          late_payment_limit_days: Number(currentLatePaymentLimitDays),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to save settings");
      }
      toast.success("Settings saved");
      await queryClient.invalidateQueries({ queryKey: queryKeys.profiles.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  function handleConnectDocuSign() {
    const clientId = process.env.NEXT_PUBLIC_DOCUSIGN_CLIENT_ID ?? "";
    const redirectUri = `${window.location.origin}/api/auth/docusign/callback`;
    const url = `https://account-d.docusign.com/oauth/auth?response_type=code&scope=signature&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    window.location.href = url;
  }

  const hasSigningProvider = !!profile.signing_provider;
  const isPro = profile.subscription_tier === "pro";

  return (
    <form onSubmit={handleSaveProfile} className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      {/* Profile Section */}
      <section id="profile" className="scroll-mt-6">
        <TerminalCard>
          <WindowChrome
            title="~/payshield/settings/profile"
            tag="profile"
            tagTone="primary"
          />
          <div className="space-y-4 p-5">
            {/* Avatar upload */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => !avatarUploading && avatarInputRef.current?.click()}
                disabled={avatarUploading}
                className="relative group size-16 rounded-md border border-border/60 bg-background/40 shrink-0 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Upload avatar"
              >
                {profile.logo_url ? (
                  <Image
                    src={profile.logo_url}
                    alt="Avatar"
                    width={64}
                    height={64}
                    className="rounded-md object-cover size-16"
                  />
                ) : (
                  <div className="size-16 bg-primary/10 text-primary flex items-center justify-center font-[family-name:var(--font-tech-mono)] text-xl font-semibold">
                    {(profile.display_name ?? profile.business_name ?? "?").charAt(0).toUpperCase()}
                  </div>
                )}
                <div
                  className={cn(
                    "absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-white",
                    avatarUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  )}
                >
                  {avatarUploading ? (
                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "$ change"
                  )}
                </div>
              </button>
              <div className="flex flex-col gap-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80">
                  // profile_photo
                </p>
                <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  {profile.logo_url ? "click_to_change" : "click_to_upload"}
                </p>
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
                disabled={avatarUploading}
              />
            </div>

            {/* Business photo upload */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => !businessPhotoUploading && businessPhotoInputRef.current?.click()}
                disabled={businessPhotoUploading}
                className="relative group size-16 rounded-md border border-border/60 bg-background/40 shrink-0 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Upload business photo"
              >
                {profile.business_photo_url ? (
                  <Image
                    src={profile.business_photo_url}
                    alt="Business photo"
                    width={64}
                    height={64}
                    className="rounded-md object-cover size-16"
                  />
                ) : profile.logo_url ? (
                  <Image
                    src={profile.logo_url}
                    alt="Fallback to profile photo"
                    width={64}
                    height={64}
                    className="rounded-md object-cover size-16 opacity-40"
                  />
                ) : (
                  <div className="size-16 bg-muted/20 text-muted-foreground/40 flex items-center justify-center">
                    <svg className="size-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
                    </svg>
                  </div>
                )}
                <div
                  className={cn(
                    "absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-white",
                    businessPhotoUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  )}
                >
                  {businessPhotoUploading ? (
                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "$ change"
                  )}
                </div>
              </button>
              <div className="flex flex-col gap-1">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80">
                  // business_photo
                </p>
                <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  {profile.business_photo_url ? "shown_on_invoices" : "appears_on_invoice_pdf"}
                </p>
              </div>
              <input
                ref={businessPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleBusinessPhotoChange}
                disabled={businessPhotoUploading}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="01" name="display_name" htmlFor="set-display-name" />
                <TerminalFieldWrap>
                  <Input
                    id="set-display-name"
                    value={currentDisplayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="your_name"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="02" name="business_name" htmlFor="set-business-name" />
                <TerminalFieldWrap>
                  <Input
                    id="set-business-name"
                    value={currentBusinessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="your_business_name"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="03" name="address_line_1" htmlFor="set-address-1" />
                <TerminalFieldWrap>
                  <Input
                    id="set-address-1"
                    value={currentAddressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="street_address"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="04" name="address_line_2" htmlFor="set-address-2" />
                <TerminalFieldWrap>
                  <Input
                    id="set-address-2"
                    value={currentAddressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="city_state_zip"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="05" name="country" htmlFor="set-country" />
                <TerminalFieldWrap>
                  <Input
                    id="set-country"
                    value={currentCountry}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="country"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="06" name="phone" htmlFor="set-phone" />
                <TerminalFieldWrap>
                  <Input
                    id="set-phone"
                    type="tel"
                    value={currentPhone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1_555_000_0000"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <NumberedFieldLabel index="07" name="tax_or_vat_id" htmlFor="set-tax-id" />
                <TerminalFieldWrap>
                  <Input
                    id="set-tax-id"
                    value={currentTaxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    placeholder="tax_or_vat_id"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
              </div>
            </div>
          </div>
        </TerminalCard>
      </section>

      <div className="flex flex-col gap-5">
      {/* Late Fee Settings Section */}
      <section id="late-fees" className="scroll-mt-6">
        <TerminalCard>
          <WindowChrome
            title="~/payshield/settings/late_fees"
            tag="billing"
            tagTone="tertiary"
          />
          <div className="space-y-4 p-5">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // applied_when_grace_period_expires_on_overdue_invoices
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="08" name="fee_type" htmlFor="set-late-fee-type" />
                <TerminalFieldWrap>
                  <Select
                    value={currentLateFeeType}
                    onValueChange={(v) => {
                      if (v) setLateFeeType(v as "flat" | "percentage");
                    }}
                  >
                    <SelectTrigger
                      id="set-late-fee-type"
                      className={cn(terminalSelectTriggerClass, "w-full")}
                    >
                      <SelectValue>
                        {currentLateFeeType === "percentage" ? "percentage_(%)" : "flat_($)"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">percentage_(%)</SelectItem>
                      <SelectItem value="flat">flat_($)</SelectItem>
                    </SelectContent>
                  </Select>
                </TerminalFieldWrap>
              </div>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel
                  index="09"
                  name={currentLateFeeType === "percentage" ? "percentage" : "amount_usd"}
                  htmlFor="set-late-fee-value"
                />
                <TerminalFieldWrap>
                  <Input
                    id="set-late-fee-value"
                    type="number"
                    min="0"
                    max={currentLateFeeType === "percentage" ? "100" : undefined}
                    step={currentLateFeeType === "percentage" ? "0.5" : "1"}
                    value={currentLateFeeValue}
                    onChange={(e) => {
                      setLateFeeValue(e.target.value);
                      setErrors((prev) => {
                        const { lateFeeValue: _, ...rest } = prev;
                        return rest;
                      });
                    }}
                    placeholder={currentLateFeeType === "percentage" ? "5" : "25"}
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
                {errors.lateFeeValue && (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-destructive">
                    // {errors.lateFeeValue.toLowerCase().replace(/ /g, "_")}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <NumberedFieldLabel index="10" name="grace_period_days" htmlFor="set-late-fee-grace" />
                <TerminalFieldWrap>
                  <Input
                    id="set-late-fee-grace"
                    type="number"
                    min="1"
                    max="90"
                    value={currentLateFeeGraceDays}
                    onChange={(e) => {
                      setLateFeeGraceDays(e.target.value);
                      setErrors((prev) => {
                        const { lateFeeGraceDays: _, ...rest } = prev;
                        return rest;
                      });
                    }}
                    placeholder="7"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
                {errors.lateFeeGraceDays ? (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-destructive">
                    // {errors.lateFeeGraceDays.toLowerCase().replace(/ /g, "_")}
                  </p>
                ) : (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                    // days_after_warning_before_fee_is_applied
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <NumberedFieldLabel index="11" name="late_payment_limit · days" htmlFor="set-late-payment-limit" />
                <TerminalFieldWrap>
                  <Input
                    id="set-late-payment-limit"
                    type="number"
                    min="1"
                    max="90"
                    value={currentLatePaymentLimitDays}
                    onChange={(e) => setLatePaymentLimitDays(e.target.value)}
                    placeholder="14"
                    className={cn(terminalInputClass, "w-full")}
                  />
                </TerminalFieldWrap>
                <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  // default_window_for_reminders_on_standalone_invoices
                </p>
              </div>
            </div>
          </div>
        </TerminalCard>
      </section>

      {/* Subscription Section */}
      <section id="subscription" className="scroll-mt-6">
        <TerminalCard>
          <WindowChrome
            title="~/payshield/settings/subscription"
            tag={isPro ? "pro" : "free"}
            tagTone={isPro ? "primary" : "muted"}
          />
          <div className="flex flex-wrap items-center gap-3 p-5">
            <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // current_plan
            </span>
            <span
              className={cn(
                pillBase,
                isPro
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/60 bg-background/40 text-muted-foreground"
              )}
            >
              [plan] {isPro ? "pro" : "free"}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {isPro ? (
                <button
                  type="button"
                  className={ghostBtnClass}
                  onClick={async () => {
                    try {
                      const res = await fetch("/api/stripe/portal", { method: "POST" });
                      if (!res.ok) throw new Error("Failed to open billing portal");
                      const data = await res.json();
                      if (data.url) window.location.href = data.url;
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Failed to open billing portal");
                    }
                  }}
                >
                  $ manage_billing
                  <span aria-hidden>→</span>
                </button>
              ) : (
                <button
                  type="button"
                  className={primaryBtnClass}
                  onClick={() => router.push("/upgrade")}
                >
                  $ upgrade_to_pro
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </button>
              )}
            </div>
          </div>
        </TerminalCard>
        {/* Save bar (saves profile + late fee fields) */}
        <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border/50 pt-4">
          <button type="submit" disabled={saving} className={primaryBtnClass}>
            $ {saving ? "saving..." : "save_settings"}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
          <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // saves_profile_and_late_fee_config
          </p>
        </div>
      </section>
      </div>
      </div>

      

      {/* AI Assistant Section */}
      <AiAssistantSection />

      {/* Signing Providers Section */}
      <section id="e-signature" className="scroll-mt-6">
        <TerminalCard>
          <WindowChrome
            title="~/payshield/settings/e_signature"
            tag={hasSigningProvider ? "connected" : "oauth"}
            tagTone={hasSigningProvider ? "tertiary" : "muted"}
          />
          <div className="space-y-4 p-5">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              // connect_a_provider_to_send_contracts_for_signature
            </p>
            {hasSigningProvider ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 rounded-md border border-border/60 bg-background/30 px-3 py-2.5">
                  <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80">
                    [provider]{" "}
                    {profile.signing_provider ?? "none"}
                  </span>
                  <span
                    className={cn(
                      pillBase,
                      "border-tertiary/40 bg-tertiary/10 text-tertiary"
                    )}
                  >
                    connected
                  </span>
                </div>
                <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  // open_any_contract_to_send_for_signing
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-md border border-dashed border-border/60 bg-background/20 p-4 space-y-2">
                  <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80">
                    // how_to_connect
                  </p>
                  <ol className="font-[family-name:var(--font-tech-mono)] text-[10px] tracking-wide text-muted-foreground/80 space-y-1">
                    <li>[01] click <span className="text-primary/80">$ connect_provider</span> to authorize via oauth</li>
                    <li>[02] sign in to the provider and authorize payshield</li>
                    <li>[03] return to payshield once connected</li>
                    <li>[04] open any contract → upload → send signers from provider</li>
                    <li>[05] mark as signed in payshield to update status</li>
                  </ol>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleConnectDocuSign}
                    className={ghostBtnClass}
                  >
                    $ connect_docusign
                    <span aria-hidden>→</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </TerminalCard>
      </section>
    </form>
  );
}
