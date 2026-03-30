"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  User,
  Briefcase,
  CreditCard,
  LinkIcon,
  FileSignature,
  Zap,
  Check,
  Settings,
} from "lucide-react";
import type { Profile } from "@/types";

interface AccountContentProps {
  profile: Profile;
  userEmail: string | null;
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-start justify-between py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground text-right max-w-[60%] truncate">
        {value || "—"}
      </span>
    </div>
  );
}

export function AccountContent({ profile, userEmail }: AccountContentProps) {
  const fullAddress = [
    profile.address_line1,
    profile.address_line2,
    profile.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account</h1>
        <p className="text-sm text-muted-foreground">
          Your profile and account overview.
        </p>
      </div>

      {/* Personal Info */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <User className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Personal Info</h2>
        </div>
        <div className="divide-y divide-border">
          <InfoRow label="Display Name" value={profile.display_name} />
          <InfoRow label="Email" value={userEmail ?? profile.email} />
          <InfoRow label="Phone" value={profile.phone} />
        </div>
      </section>

      {/* Business Info */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Briefcase className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Business Info</h2>
        </div>
        <div className="divide-y divide-border">
          <InfoRow label="Business Name" value={profile.business_name} />
          <InfoRow label="Address" value={fullAddress || null} />
          <InfoRow label="Country" value={profile.country} />
          <InfoRow label="Tax/VAT ID" value={profile.tax_id} />
        </div>
      </section>

      {/* Subscription */}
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
        {profile.subscription_tier === "free" && (
          <Link href="/upgrade">
            <Button className="mt-4 bg-primary-container text-primary-foreground hover:bg-primary-container/90">
              <Zap className="size-4" data-icon="inline-start" />
              Upgrade to Pro
            </Button>
          </Link>
        )}
      </section>

      {/* Integrations */}
      <section className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <LinkIcon className="size-4 text-primary" />
          <h2 className="text-lg font-semibold">Integrations</h2>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-muted-foreground" />
              <span className="text-sm">Stripe Connect</span>
            </div>
            {profile.stripe_account_id ? (
              <div className="flex items-center gap-1.5">
                <Check className="size-3.5 text-tertiary" />
                <span className="text-xs font-medium text-tertiary">
                  Connected
                </span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">
                Not connected
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSignature className="size-4 text-muted-foreground" />
              <span className="text-sm">E-Signature</span>
            </div>
            {profile.signing_provider ? (
              <div className="flex items-center gap-1.5">
                <Check className="size-3.5 text-tertiary" />
                <span className="text-xs font-medium text-tertiary">
                  {profile.signing_provider === "docusign"
                    ? "DocuSign"
                    : "Dropbox Sign"}
                </span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">
                Not connected
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Edit link */}
      <div className="flex justify-center pb-4">
        <Link href="/settings">
          <Button variant="outline" className="gap-2">
            <Settings className="size-4" />
            Edit in Settings
          </Button>
        </Link>
      </div>
    </div>
  );
}
