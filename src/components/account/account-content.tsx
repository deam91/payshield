"use client";

import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchCurrentProfile } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

interface AccountContentProps {
  userId: string;
  userEmail: string | null;
}

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground";

const pillBase =
  "inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest";

function InfoRow({
  index,
  label,
  value,
}: {
  index: string;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border/60 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest">
      <span className="shrink-0 text-primary/60">[#{index}]</span>
      <span className="shrink-0 text-muted-foreground/80">{label}</span>
      <span className="ml-auto min-w-0 truncate text-right normal-case tracking-normal text-foreground/90">
        {value || "--"}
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

  const isPro = profile.subscription_tier === "pro";

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <div className="fade-up space-y-3">
        <div className="flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          //10.account - account.overview
        </div>
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em]">
          Your <span className="text-primary">account</span>
          <span className="text-muted-foreground">.</span>
        </h1>
        <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
          // profile · business · subscription · integrations
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {/* Personal Info */}
        <TerminalCard>
          <WindowChrome
            title="~/payshield/account/personal"
            tag="info"
            tagTone="primary"
          />
          <div className="flex flex-col gap-1.5 p-5">
            <InfoRow index="01" label="display_name" value={profile.display_name} />
            <InfoRow index="02" label="email" value={userEmail ?? profile.email} />
            <InfoRow index="03" label="phone" value={profile.phone} />
          </div>
        </TerminalCard>

        {/* Business Info */}
        <TerminalCard>
          <WindowChrome
            title="~/payshield/account/business"
            tag="info"
            tagTone="tertiary"
          />
          <div className="flex flex-col gap-1.5 p-5">
            <InfoRow index="04" label="business_name" value={profile.business_name} />
            <InfoRow index="05" label="address" value={fullAddress || null} />
            <InfoRow index="06" label="country" value={profile.country} />
            <InfoRow index="07" label="tax_or_vat_id" value={profile.tax_id} />
          </div>
        </TerminalCard>

        {/* Subscription */}
        <TerminalCard>
          <WindowChrome
            title="~/payshield/account/subscription"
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
            {!isPro && (
              <Link href="/upgrade?from=account" className={cn(primaryBtnClass, "ml-auto")}>
                $ upgrade_to_pro
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
            )}
            {isPro && (
              <Link
                href="/account/manage-subscription"
                className={cn(ghostBtnClass, "ml-auto")}
              >
                $ manage_subscription
                <span aria-hidden>→</span>
              </Link>
            )}
          </div>
        </TerminalCard>

        {/* Integrations */}
        <TerminalCard>
          <WindowChrome
            title="~/payshield/account/integrations"
            tag="oauth"
            tagTone={profile.signing_provider ? "tertiary" : "muted"}
          />
          <div className="flex flex-col gap-1.5 p-5">
            <div className="flex items-center gap-3 rounded-md border border-border/60 bg-background/30 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest">
              <span className="shrink-0 text-primary/60">[#01]</span>
              <span className="shrink-0 text-muted-foreground/80">e_signature</span>
              <span className="ml-auto">
                {profile.signing_provider ? (
                  <span
                    className={cn(
                      pillBase,
                      "border-tertiary/40 bg-tertiary/10 text-tertiary"
                    )}
                  >
                    {profile.signing_provider ?? "none"}
                  </span>
                ) : (
                  <span className="text-muted-foreground/40">not_connected</span>
                )}
              </span>
            </div>
          </div>
        </TerminalCard>

        {/* Edit link */}
        <div className="flex justify-center pt-2">
          <Link href="/settings" className={ghostBtnClass}>
            $ edit_in_settings
            <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
