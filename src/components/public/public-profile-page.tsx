import { AvailabilityBadge } from "@/components/profile/availability-badge";
import { CaseStudyCard } from "@/components/profile/case-study-card";
import type { CaseStudy, Profile, ProfileDetails, SpecialtyStack } from "@/types";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";

interface PublicProfilePageProps {
  profile: Pick<Profile, "id" | "display_name" | "business_name" | "logo_url">;
  details: ProfileDetails;
  specialtyStack: SpecialtyStack[];
  caseStudies: CaseStudy[];
}

const CATEGORY_COLORS: Record<SpecialtyStack["category"], string> = {
  tech: "bg-primary/10 text-primary",
  industry: "bg-tertiary/15 text-tertiary",
  "service-type": "bg-muted text-muted-foreground",
};

const CATEGORY_LABELS: Record<SpecialtyStack["category"], string> = {
  tech: "Tech",
  industry: "Industry",
  "service-type": "Service",
};

// Group tags by category
function groupTags(tags: SpecialtyStack[]): Record<SpecialtyStack["category"], SpecialtyStack[]> {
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

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <header className="flex items-start gap-4 mb-8">
          {profile.logo_url ? (
            <Image
              src={profile.logo_url}
              alt={name}
              width={64}
              height={64}
              className="size-16 rounded-xl object-cover border border-border shrink-0"
            />
          ) : (
            <div className="size-16 rounded-xl bg-muted border border-border flex items-center justify-center text-2xl font-bold text-foreground shrink-0">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-foreground leading-tight">{name}</h1>
            {profile.business_name && profile.display_name && (
              <p className="text-sm text-muted-foreground mt-0.5">{profile.business_name}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <AvailabilityBadge
                status={details.availability_status}
                availableUntil={details.available_until}
              />
              {details.show_rate && (details.rate_min || details.rate_max) && (
                <span className="text-xs text-muted-foreground">
                  {details.rate_min && details.rate_max
                    ? `${formatCurrency(details.rate_min, "USD")}–${formatCurrency(details.rate_max, "USD")}/hr`
                    : details.rate_min
                      ? `From ${formatCurrency(details.rate_min, "USD")}/hr`
                      : `Up to ${formatCurrency(details.rate_max!, "USD")}/hr`}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* ── Bio ─────────────────────────────────────────────────────────── */}
        {details.bio && (
          <section className="mb-8">
            <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
              {details.bio}
            </p>
          </section>
        )}

        {/* ── Meta: timezone & languages ───────────────────────────────────── */}
        {(details.timezone || (details.languages && details.languages.length > 0)) && (
          <section className="mb-8 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {details.timezone && (
              <span>
                <span className="font-medium text-foreground">Timezone</span>{" "}
                {details.timezone}
              </span>
            )}
            {details.languages && details.languages.length > 0 && (
              <span>
                <span className="font-medium text-foreground">Languages</span>{" "}
                {details.languages.join(", ")}
              </span>
            )}
          </section>
        )}

        {/* ── Specialty stack ──────────────────────────────────────────────── */}
        {hasAnyTags && (
          <section className="mb-10">
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Specialty
            </h2>
            <div className="flex flex-col gap-3">
              {(["tech", "industry", "service-type"] as SpecialtyStack["category"][]).map(
                (cat) => {
                  const catTags = grouped[cat];
                  if (!catTags.length) return null;
                  return (
                    <div key={cat} className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground w-16 shrink-0">
                        {CATEGORY_LABELS[cat]}
                      </span>
                      {catTags.map((t) => (
                        <span
                          key={t.id}
                          className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${CATEGORY_COLORS[cat]}`}
                        >
                          {t.tag}
                        </span>
                      ))}
                    </div>
                  );
                }
              )}
            </div>
          </section>
        )}

        {/* ── Case studies ────────────────────────────────────────────────── */}
        {caseStudies.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Case studies
            </h2>
            <div className="flex flex-col gap-4">
              {caseStudies.map((cs) => (
                <CaseStudyCard key={cs.id} caseStudy={cs} readOnly />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
