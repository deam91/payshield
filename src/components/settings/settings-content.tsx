"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Link as LinkIcon,
  Pen,
  Check,
  Zap,
  FileSignature,
  Receipt,
} from "lucide-react";
import type { Profile } from "@/types";

interface SettingsContentProps {
  profile: Profile;
}

export function SettingsContent({ profile }: SettingsContentProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [businessName, setBusinessName] = useState(
    profile.business_name ?? ""
  );
  const [addressLine1, setAddressLine1] = useState(
    profile.address_line1 ?? ""
  );
  const [addressLine2, setAddressLine2] = useState(
    profile.address_line2 ?? ""
  );
  const [country, setCountry] = useState(profile.country ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [taxId, setTaxId] = useState(profile.tax_id ?? "");
  const [connectingStripe, setConnectingStripe] = useState(false);
  const [lateFeeType, setLateFeeType] = useState<"flat" | "percentage">(profile.late_fee_type ?? "percentage");
  const [lateFeeValue, setLateFeeValue] = useState(String(profile.late_fee_value ?? 5));
  const [lateFeeGraceDays, setLateFeeGraceDays] = useState(String(profile.late_fee_grace_days ?? 7));

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/settings/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: displayName,
          business_name: businessName,
          address_line1: addressLine1,
          address_line2: addressLine2,
          country,
          phone,
          tax_id: taxId,
          late_fee_type: lateFeeType,
          late_fee_value: Number(lateFeeValue),
          late_fee_grace_days: Number(lateFeeGraceDays),
        }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleConnectStripe() {
    setConnectingStripe(true);
    try {
      const res = await fetch("/api/stripe/connect", {
        method: "POST",
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } finally {
      setConnectingStripe(false);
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

  const hasStripeConnected = !!profile.stripe_account_id;
  const hasSigningProvider = !!profile.signing_provider;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account, integrations, and subscription.
        </p>
      </div>

      {/* Profile Section */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Pen className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Profile</h2>
        </div>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="businessName">Business Name</Label>
            <Input
              id="businessName"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Your business name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="addressLine1">Address</Label>
            <Input
              id="addressLine1"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="Street address"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="addressLine2">City, State, Zip</Label>
            <Input
              id="addressLine2"
              value={addressLine2}
              onChange={(e) => setAddressLine2(e.target.value)}
              placeholder="City, State, ZIP"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Country"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="taxId">Tax/VAT ID</Label>
            <Input
              id="taxId"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="Tax or VAT ID"
            />
          </div>
          <Button
            type="submit"
            className="bg-primary-container text-primary-foreground hover:bg-primary-container/90"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </section>

      {/* Late Fee Settings Section */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Receipt className="size-4 text-primary" />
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
                value={lateFeeType}
                onChange={(e) => setLateFeeType(e.target.value as "flat" | "percentage")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount ($)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lateFeeValue">
                {lateFeeType === "percentage" ? "Percentage" : "Amount"}
              </Label>
              <Input
                id="lateFeeValue"
                type="number"
                min="0"
                step={lateFeeType === "percentage" ? "0.5" : "1"}
                value={lateFeeValue}
                onChange={(e) => setLateFeeValue(e.target.value)}
                placeholder={lateFeeType === "percentage" ? "5" : "25"}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lateFeeGraceDays">Grace Period (days)</Label>
            <Input
              id="lateFeeGraceDays"
              type="number"
              min="1"
              max="30"
              value={lateFeeGraceDays}
              onChange={(e) => setLateFeeGraceDays(e.target.value)}
              placeholder="7"
            />
            <p className="text-xs text-muted-foreground">
              Days after late fee warning before the fee is applied
            </p>
          </div>
        </div>
      </section>

      {/* Stripe Connect Section */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <CreditCard className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Stripe Connect</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Connect your Stripe account to accept payments directly on invoices.
        </p>
        {hasStripeConnected ? (
          <div className="flex items-center gap-2">
            <Check className="size-4 text-tertiary" />
            <span className="text-sm font-medium text-tertiary">
              Stripe connected
            </span>
            <Badge variant="secondary" className="ml-2">
              {profile.stripe_account_id}
            </Badge>
          </div>
        ) : (
          <Button
            onClick={handleConnectStripe}
            disabled={connectingStripe}
            variant="outline"
          >
            <LinkIcon className="size-4" data-icon="inline-start" />
            {connectingStripe ? "Connecting..." : "Connect Stripe Account"}
          </Button>
        )}
      </section>

      {/* Subscription Section */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Zap className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Subscription</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Current plan:</span>
          <Badge
            className={
              profile.subscription_tier === "pro"
                ? "bg-primary-container text-primary-foreground hover:bg-primary-container"
                : ""
            }
          >
            {profile.subscription_tier === "pro" ? "Pro" : "Free"}
          </Badge>
        </div>
        {profile.subscription_tier === "free" ? (
          <Button
            className="mt-4 bg-primary-container text-primary-foreground hover:bg-primary-container/90"
            onClick={() => router.push("/upgrade")}
          >
            <Zap className="size-4" data-icon="inline-start" />
            Upgrade to Pro
          </Button>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Manage your subscription in the{" "}
            <a
              href="https://billing.stripe.com/p/login/test"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Stripe Customer Portal
            </a>
            .
          </p>
        )}
      </section>

      {/* Signing Providers Section */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <FileSignature className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">E-Signature Provider</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Connect a signing provider to enable e-signatures on contracts.
        </p>
        {hasSigningProvider ? (
          <div className="flex items-center gap-2">
            <Check className="size-4 text-tertiary" />
            <span className="text-sm font-medium text-tertiary">
              {profile.signing_provider === "docusign"
                ? "DocuSign"
                : "Dropbox Sign"}{" "}
              connected
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleConnectDocuSign}>
              Connect DocuSign
            </Button>
            <Button variant="outline" onClick={handleConnectDropboxSign}>
              Connect Dropbox Sign
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
