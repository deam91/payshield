"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchCurrentProfile } from "@/lib/supabase/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  UserIcon,
  BriefcaseIcon,
  CreditCardIcon,
  LinkIcon,
  DocumentTextIcon,
  BoltIcon,
  CheckIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";

interface AccountContentProps {
  userId: string;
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

export function AccountContent({ userId, userEmail }: AccountContentProps) {
  const supabase = createClient();

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  if (!profile) return null;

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
          <UserIcon className="size-4 text-primary" />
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
          <BriefcaseIcon className="size-4 text-primary" />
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
        {profile.subscription_tier === "free" && (
          <Link href="/upgrade">
            <Button className="mt-4 bg-primary-container text-on-primary-container hover:bg-primary-container/90">
              <BoltIcon className="size-4" data-icon="inline-start" />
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
              <DocumentTextIcon className="size-4 text-muted-foreground" />
              <span className="text-sm">E-Signature</span>
            </div>
            {profile.signing_provider ? (
              <div className="flex items-center gap-1.5">
                <CheckIcon className="size-3.5 text-tertiary" />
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
            <Cog6ToothIcon className="size-4" />
            Edit in Settings
          </Button>
        </Link>
      </div>
    </div>
  );
}
