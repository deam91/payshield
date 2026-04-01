"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  PencilIcon,
  CheckIcon,
  BoltIcon,
  DocumentTextIcon,
  ReceiptPercentIcon,
  SparklesIcon,
  ClipboardDocumentIcon,
} from "@heroicons/react/24/outline";
import { toast } from "sonner";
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
  const [lateFeeType, setLateFeeType] = useState<"flat" | "percentage">(profile.late_fee_type ?? "percentage");
  const [lateFeeValue, setLateFeeValue] = useState(String(profile.late_fee_value ?? 5));
  const [lateFeeGraceDays, setLateFeeGraceDays] = useState(String(profile.late_fee_grace_days ?? 7));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validateLateFeeFields(): boolean {
    const newErrors: Record<string, string> = {};
    const graceDays = Number(lateFeeGraceDays);
    const feeValue = Number(lateFeeValue);

    if (!Number.isInteger(graceDays) || graceDays < 1 || graceDays > 90) {
      newErrors.lateFeeGraceDays = "Grace days must be a whole number between 1 and 90";
    }
    if (isNaN(feeValue) || feeValue < 0) {
      newErrors.lateFeeValue = "Fee value must be non-negative";
    }
    if (lateFeeType === "percentage" && feeValue > 100) {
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
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to save settings");
      }
      toast.success("Settings saved");
      router.refresh();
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
          <PencilIcon className="size-4 text-primary" />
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
                max={lateFeeType === "percentage" ? "100" : undefined}
                step={lateFeeType === "percentage" ? "0.5" : "1"}
                value={lateFeeValue}
                onChange={(e) => { setLateFeeValue(e.target.value); setErrors((prev) => { const { lateFeeValue: _, ...rest } = prev; return rest; }); }}
                placeholder={lateFeeType === "percentage" ? "5" : "25"}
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
              value={lateFeeGraceDays}
              onChange={(e) => { setLateFeeGraceDays(e.target.value); setErrors((prev) => { const { lateFeeGraceDays: _, ...rest } = prev; return rest; }); }}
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
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <BoltIcon className="size-4 text-primary" />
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
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <SparklesIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">AI Assistant</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Connect AI assistants like Claude Code or Cursor to manage your
          PayShield account.
        </p>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mcpUrl">MCP Server URL</Label>
            <div className="flex gap-2">
              <Input
                id="mcpUrl"
                readOnly
                value={
                  typeof window !== "undefined"
                    ? `${window.location.origin}/api/mcp`
                    : "/api/mcp"
                }
                className="font-mono text-xs"
              />
              <Button
                variant="outline"
                size="icon"
                className="shrink-0"
                onClick={() => {
                  const mcpUrl = `${window.location.origin}/api/mcp`;
                  const config = JSON.stringify(
                    {
                      mcpServers: {
                        payshield: {
                          url: mcpUrl,
                        },
                      },
                    },
                    null,
                    2
                  );
                  navigator.clipboard.writeText(config);
                  toast.success("MCP config copied to clipboard");
                }}
              >
                <ClipboardDocumentIcon className="size-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-dashed border-border p-4">
            <p className="mb-2 text-sm font-medium">Connected Apps</p>
            <p className="text-xs text-muted-foreground">
              Connected apps will appear here after you authorize an AI
              assistant.
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            Your AI assistant will connect via OAuth. No manual token setup
            needed.
          </p>
        </div>
      </section>

      {/* Signing Providers Section */}
      <section className="rounded-xl border bg-card p-6">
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
    </div>
  );
}
