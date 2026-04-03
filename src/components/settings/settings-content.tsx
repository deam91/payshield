"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BoltIcon,
  CheckIcon,
  DocumentTextIcon,
  PencilIcon,
  ReceiptPercentIcon,
  CameraIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchCurrentProfile } from "@/lib/supabase/queries";
import { toast } from "sonner";
import { AiAssistantSection } from "./ai-assistant-section";
import { MatchPreferencesForm } from "@/components/matching/match-preferences-form";

interface SettingsContentProps {
  userId: string;
}

export function SettingsContent({ userId }: SettingsContentProps) {
  const supabase = createClient();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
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

  function handleConnectDropboxSign() {
    const clientId = process.env.NEXT_PUBLIC_DROPBOX_SIGN_CLIENT_ID ?? "";
    const redirectUri = `${window.location.origin}/api/auth/dropbox-sign/callback`;
    const url = `https://app.hellosign.com/oauth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    window.location.href = url;
  }

  const hasSigningProvider = !!profile.signing_provider;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account, integrations, and subscription.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* Profile Section */}
      <section id="profile" className="rounded-xl border bg-card p-6 scroll-mt-6 lg:col-span-2">
        <div className="mb-4 flex items-center gap-2">
          <PencilIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Profile</h2>
        </div>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          {/* Avatar upload */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => !avatarUploading && avatarInputRef.current?.click()}
              disabled={avatarUploading}
              className="relative group size-16 rounded-full shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Upload avatar"
            >
              {profile.logo_url ? (
                <Image
                  src={profile.logo_url}
                  alt="Avatar"
                  width={64}
                  height={64}
                  className="rounded-full object-cover size-16"
                />
              ) : (
                <div className="size-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-semibold">
                  {(profile.display_name ?? profile.business_name ?? "?").charAt(0).toUpperCase()}
                </div>
              )}
              <div className={cn(
                "absolute inset-0 rounded-full bg-black/50 flex items-center justify-center transition-opacity",
                avatarUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              )}>
                {avatarUploading ? (
                  <div className="size-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <CameraIcon className="size-5 text-white" />
                )}
              </div>
            </button>
            <div>
              <p className="text-sm font-medium text-foreground">Profile photo</p>
              <p className="text-xs text-muted-foreground">
                {profile.logo_url ? "Click to change" : "Click to upload"}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                value={currentDisplayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="businessName">Business Name</Label>
              <Input
                id="businessName"
                value={currentBusinessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Your business name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addressLine1">Address</Label>
              <Input
                id="addressLine1"
                value={currentAddressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Street address"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addressLine2">City, State, Zip</Label>
              <Input
                id="addressLine2"
                value={currentAddressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                placeholder="City, State, ZIP"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={currentCountry}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={currentPhone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="taxId">Tax/VAT ID</Label>
              <Input
                id="taxId"
                value={currentTaxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="Tax or VAT ID"
              />
            </div>
          </div>
          <Button
            type="submit"
            className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </section>

      {/* Late Fee Settings Section */}
      <section id="late-fees" className="rounded-xl border bg-card p-6 scroll-mt-6">
        <div className="mb-4 flex items-center gap-2">
          <ReceiptPercentIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Late Fee Settings</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Configure automatic late fees for overdue invoices. These apply when a
          late fee warning is sent and the grace period expires.
        </p>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lateFeeType">Fee Type</Label>
              <select
                id="lateFeeType"
                value={currentLateFeeType}
                onChange={(e) => setLateFeeType(e.target.value as "flat" | "percentage")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount ($)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lateFeeValue">
                {currentLateFeeType === "percentage" ? "Percentage" : "Amount"}
              </Label>
              <Input
                id="lateFeeValue"
                type="number"
                min="0"
                max={currentLateFeeType === "percentage" ? "100" : undefined}
                step={currentLateFeeType === "percentage" ? "0.5" : "1"}
                value={currentLateFeeValue}
                onChange={(e) => {
                  setLateFeeValue(e.target.value);
                  setErrors((prev) => { const { lateFeeValue: _, ...rest } = prev; return rest; });
                }}
                placeholder={currentLateFeeType === "percentage" ? "5" : "25"}
              />
              {errors.lateFeeValue && (
                <p className="text-xs text-destructive">{errors.lateFeeValue}</p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lateFeeGraceDays">Grace Period (days)</Label>
            <Input
              id="lateFeeGraceDays"
              type="number"
              min="1"
              max="90"
              value={currentLateFeeGraceDays}
              onChange={(e) => {
                setLateFeeGraceDays(e.target.value);
                setErrors((prev) => { const { lateFeeGraceDays: _, ...rest } = prev; return rest; });
              }}
              placeholder="7"
            />
            {errors.lateFeeGraceDays ? (
              <p className="text-xs text-destructive">{errors.lateFeeGraceDays}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Days after late fee warning before the fee is applied
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Subscription Section */}
      <section id="subscription" className="rounded-xl border bg-card p-6 scroll-mt-6">
        <div className="mb-4 flex items-center gap-2">
          <BoltIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Subscription</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Current plan:</span>
          <Badge
            className={
              profile.subscription_tier === "pro"
                ? "bg-primary-container text-on-primary-container hover:bg-primary-container"
                : ""
            }
          >
            {profile.subscription_tier === "pro" ? "Pro" : "Free"}
          </Badge>
        </div>
        {profile.subscription_tier === "free" ? (
          <Button
            className="mt-4 bg-primary-container text-on-primary-container hover:bg-primary-container/90"
            onClick={() => router.push("/upgrade")}
          >
            <BoltIcon className="size-4" data-icon="inline-start" />
            Upgrade to Pro
          </Button>
        ) : (
          <Button
            className="mt-4"
            variant="outline"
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
            Manage Subscription
          </Button>
        )}
      </section>

      {/* AI Assistant Section */}
      <AiAssistantSection />

      {/* Signing Providers Section */}
      <section id="e-signature" className="rounded-xl border bg-card p-6 scroll-mt-6">
        <div className="mb-4 flex items-center gap-2">
          <DocumentTextIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">E-Signature Provider</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Connect a signing provider to enable e-signatures on contracts.
        </p>
        {hasSigningProvider ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckIcon className="size-4 text-tertiary" />
              <span className="text-sm font-medium text-tertiary">
                {profile.signing_provider === "docusign"
                  ? "DocuSign"
                  : "Dropbox Sign"}{" "}
                connected
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              You can now send contracts for signing from any contract detail page.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-dashed border-border p-4 space-y-3">
              <p className="text-sm font-medium">How to connect DocuSign:</p>
              <ol className="text-xs text-muted-foreground space-y-2 list-decimal list-inside">
                <li>Click <strong>Connect DocuSign</strong> below — you&apos;ll be redirected to DocuSign</li>
                <li>Sign in with your DocuSign account and authorize PayShield</li>
                <li>You&apos;ll be redirected back here once connected</li>
                <li>Open any contract → click <strong>Upload to DocuSign</strong> → add signers and send from DocuSign</li>
                <li>Once signed, click <strong>Mark as Signed</strong> in PayShield to update the status</li>
              </ol>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleConnectDocuSign}>
                Connect DocuSign
              </Button>
              <Button variant="outline" onClick={handleConnectDropboxSign}>
                Connect Dropbox Sign
              </Button>
            </div>
          </div>
        )}
      </section>
      {/* Matching Preferences Section */}
      <section id="matching-preferences" className="rounded-xl border bg-card p-6 scroll-mt-6 lg:col-span-3">
        <div className="mb-4 flex items-center gap-2">
          <SparklesIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Matching Preferences</h2>
        </div>
        <p className="mb-6 text-sm text-muted-foreground">
          Configure which types of projects you want to be matched with.
        </p>
        <MatchPreferencesForm />
      </section>
      </div>
    </div>
  );
}
