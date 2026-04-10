import { AvailabilityBadge } from "@/components/profile/availability-badge";
import { CaseStudyCard } from "@/components/profile/case-study-card";
import {
    SectionLabel,
    TerminalCard,
    WindowChrome,
} from "@/components/shared/terminal";
import { formatCurrency } from "@/lib/utils";
import type { CaseStudy, Profile, ProfileDetails, SpecialtyStack } from "@/types";
import Image from "next/image";

interface PublicProfilePageProps {
  profile: Pick<Profile, "id" | "display_name" | "business_name" | "logo_url">;
  details: ProfileDetails;
  specialtyStack: SpecialtyStack[];
  caseStudies: CaseStudy[];
}

const CATEGORY_LABELS: Record<SpecialtyStack["category"], string> = {
  tech: "tech",
  industry: "industry",
  "service-type": "service",
};

const CATEGORY_TONE: Record<SpecialtyStack["category"], string> = {
  tech: "border-primary/40 bg-primary/10 text-primary",
  industry: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  "service-type": "border-border/60 bg-background/40 text-muted-foreground",
};

const mono = "font-[family-name:var(--font-tech-mono)]";
const microMono = `${mono} text-[10px] uppercase tracking-widest text-muted-foreground/70`;

function groupTags(
  tags: SpecialtyStack[]
): Record<SpecialtyStack["category"], SpecialtyStack[]> {
  return tags.reduce(
    (acc, tag) => {
      acc[tag.category] = [...(acc[tag.category] ?? []), tag];
      return acc;
    },
    { tech: [], industry: [], "service-type": [] } as Record<
      SpecialtyStack["category"],
      SpecialtyStack[]
    >
  );
}

export function PublicProfilePage({
  profile,
  details,
  specialtyStack,
  caseStudies,
}: PublicProfilePageProps) {
  const name = profile.display_name ?? profile.business_name ?? "Freelancer";
  const grouped = groupTags(specialtyStack);
  const hasAnyTags = specialtyStack.length > 0;
  const slug = details.profile_url_slug ?? "freelancer";

  return (
    <div className="dark relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased">
      <style>{`
        .tech-grid {
          background-image:
            linear-gradient(to right, rgba(184, 195, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(184, 195, 255, 0.055) 1px, transparent 1px);
          background-size: 56px 56px;
        }
        .tech-grid-mask {
          -webkit-mask-image: radial-gradient(ellipse 90% 60% at 50% 0%, black 35%, transparent 80%);
                  mask-image: radial-gradient(ellipse 90% 60% at 50% 0%, black 35%, transparent 80%);
        }
        .glow-primary {
          box-shadow: 0 0 80px -10px rgba(184, 195, 255, 0.25);
        }
        .mesh {
          background:
            radial-gradient(ellipse 60% 40% at 20% 0%, rgba(184, 195, 255, 0.16), transparent 60%),
            radial-gradient(ellipse 70% 50% at 85% 10%, rgba(109, 113, 232, 0.18), transparent 65%);
        }
      `}</style>

      <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
      <div className="tech-grid tech-grid-mask pointer-events-none absolute inset-0" aria-hidden />

      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5 sm:px-6">
          <span className={`${mono} text-[10px] uppercase tracking-widest text-muted-foreground`}>
            payshield.app/<span className="text-foreground">{slug}</span>
          </span>
          <div className={`${mono} text-[9px] uppercase tracking-widest text-muted-foreground`}>
            powered by <span className="text-primary">payshield</span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-3xl space-y-6 px-5 pb-24 pt-10 sm:px-6">
        {/* ── Profile card ─────────────────────────────────────────── */}
        <TerminalCard className="glow-primary">
          <WindowChrome
            title={`~/payshield/${slug}`}
            tag="public_profile"
            tagTone="primary"
          />
          <div className="space-y-5 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              {profile.logo_url ? (
                <Image
                  src={profile.logo_url}
                  alt={name}
                  width={72}
                  height={72}
                  className="size-16 shrink-0 rounded-xl border border-border/60 object-cover sm:size-18"
                />
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background/40 text-2xl font-bold text-foreground sm:size-18">
                  {name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <div className={`${microMono} flex items-center gap-2`}>
                  <span className="text-primary/60">›</span>
                  <span>profile.identity</span>
                </div>
                <h1 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                  {name}
                </h1>
                {profile.business_name && profile.display_name && (
                  <p className={`${mono} text-[11px] uppercase tracking-widest text-muted-foreground`}>
                    // {profile.business_name.toLowerCase()}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <AvailabilityBadge
                    status={details.availability_status}
                    availableUntil={details.available_until}
                  />
                  {details.show_rate && (details.rate_min || details.rate_max) && (
                    <span
                      className={`${mono} inline-flex items-center gap-1 rounded-sm border border-border/60 bg-background/40 px-2 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground`}
                    >
                      $ rate →{" "}
                      <span className="text-foreground">
                        {details.rate_min && details.rate_max
                          ? `${formatCurrency(details.rate_min, "USD")}–${formatCurrency(details.rate_max, "USD")}`
                          : details.rate_min
                            ? `from ${formatCurrency(details.rate_min, "USD")}`
                            : `up to ${formatCurrency(details.rate_max!, "USD")}`}
                        /hr
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {details.bio && (
              <div className="space-y-2 border-t border-dashed border-border/50 pt-4">
                <p className={microMono}>// bio</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                  {details.bio}
                </p>
              </div>
            )}

            {/* Meta strip */}
            {(details.timezone || (details.languages && details.languages.length > 0)) && (
              <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-dashed border-border/50 pt-4">
                {details.timezone && (
                  <div className="space-y-0.5">
                    <p className={microMono}>// timezone</p>
                    <p className={`${mono} text-[11px] text-foreground`}>
                      {details.timezone}
                    </p>
                  </div>
                )}
                {details.languages && details.languages.length > 0 && (
                  <div className="space-y-0.5">
                    <p className={microMono}>// languages</p>
                    <p className={`${mono} text-[11px] text-foreground`}>
                      {details.languages.join(", ")}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </TerminalCard>

        {/* ── Specialty stack ──────────────────────────────────────── */}
        {hasAnyTags && (
          <TerminalCard>
            <WindowChrome
              title="~/payshield/profile/stack"
              tag={`${specialtyStack.length}`}
            />
            <div className="space-y-4 p-6">
              <SectionLabel code="specialty_stack" />
              <div className="space-y-3">
                {(["tech", "industry", "service-type"] as SpecialtyStack["category"][]).map(
                  (cat) => {
                    const catTags = grouped[cat];
                    if (!catTags.length) return null;
                    return (
                      <div key={cat} className="flex flex-wrap items-center gap-2">
                        <span
                          className={`${microMono} w-20 shrink-0 text-primary/70`}
                        >
                          [{CATEGORY_LABELS[cat]}]
                        </span>
                        {catTags.map((t) => (
                          <span
                            key={t.id}
                            className={`inline-flex items-center rounded-sm border px-2 py-0.5 ${mono} text-[10px] uppercase tracking-widest ${CATEGORY_TONE[cat]}`}
                          >
                            {t.tag}
                          </span>
                        ))}
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          </TerminalCard>
        )}

        {/* ── Case studies ─────────────────────────────────────────── */}
        {caseStudies.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <span className="inline-block h-px w-8 bg-primary/60" />
              <span className={`${mono} text-[10px] uppercase tracking-widest text-primary`}>
                //02 - case_studies / {caseStudies.length}
              </span>
            </div>
            <div className="flex flex-col gap-4">
              {caseStudies.map((cs, i) => (
                <CaseStudyCard key={cs.id} caseStudy={cs} index={i + 1} readOnly />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
