import { PublicProfilePage } from "@/components/public/public-profile-page";
import { JsonLd } from "@/lib/seo/JsonLd";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ slug: string }>;
}

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

// A profile is considered "thin" if the bio is under 50 words AND there are
// no public case studies. Thin profiles are noindexed so Google does not
// see them as low-quality pages dragging down site-wide quality signals.
// They still render for direct visitors and keep `follow` so link equity
// from any outbound mentions still flows through.
const THIN_BIO_WORD_THRESHOLD = 50;

function countWords(text: string | null | undefined): number {
  return (text ?? "").trim().split(/\s+/).filter(Boolean).length;
}

function isThinProfile(bio: string | null | undefined, caseStudyCount: number): boolean {
  return countWords(bio) < THIN_BIO_WORD_THRESHOLD && caseStudyCount === 0;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = createAdminClient();

  const { data: details } = await supabase
    .from("profile_details")
    .select("user_id, bio")
    .eq("profile_url_slug", slug)
    .maybeSingle();

  if (!details) {
    return {
      title: "Profile not found",
      robots: { index: false, follow: false },
    };
  }

  const [{ data: profile }, { count: caseStudyCount }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, business_name")
      .eq("id", details.user_id)
      .maybeSingle(),
    supabase
      .from("case_studies")
      .select("id", { count: "exact", head: true })
      .eq("user_id", details.user_id)
      .eq("is_public", true),
  ]);

  const name = profile?.display_name ?? profile?.business_name ?? "Freelancer";
  const title = `${name} - Freelancer Profile`;
  const description = details.bio ?? `View ${name}'s freelancer profile on PayShield.`;
  const thin = isThinProfile(details.bio, caseStudyCount ?? 0);

  return {
    title,
    description,
    alternates: { canonical: `/${slug}` },
    // Thin profiles are indexed=false; rich profiles inherit the root's
    // index=true/follow=true from app/layout.tsx.
    ...(thin && { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      type: "profile",
      url: `/${slug}`,
    },
  };
}

export default async function PublicProfileSlugPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createAdminClient();

  const { data: details } = await supabase
    .from("profile_details")
    .select("*")
    .eq("profile_url_slug", slug)
    .maybeSingle();

  if (!details) notFound();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, business_name, logo_url")
    .eq("id", details.user_id)
    .maybeSingle();

  if (!profile) notFound();

  const { data: specialtyStack } = await supabase
    .from("specialty_stack")
    .select("id, tag, category, display_order, user_id, created_at")
    .eq("user_id", details.user_id)
    .order("display_order");

  const { data: caseStudies } = await supabase
    .from("case_studies")
    .select("*")
    .eq("user_id", details.user_id)
    .eq("is_public", true)
    .order("display_order");

  const name = profile.display_name ?? profile.business_name ?? "Freelancer";
  const profileUrl = `${siteUrl}/${slug}`;

  // Person/ProfilePage JSON-LD. Dynamic fields (name, bio, image) flow from
  // Supabase. The JsonLd component JSON.stringify()s the object and escapes
  // "<" so user-controlled strings cannot break out of the <script> block.
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url: profileUrl,
    jobTitle: "Freelancer",
    ...(profile.logo_url && { image: profile.logo_url }),
    ...(details.bio && { description: details.bio }),
  };

  const profilePageSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: profileUrl,
    mainEntity: personSchema,
    dateModified: new Date().toISOString(),
  };

  return (
    <>
      <JsonLd id={`ld-person-${slug}`} data={personSchema} />
      <JsonLd id={`ld-profilepage-${slug}`} data={profilePageSchema} />
      <PublicProfilePage
        profile={profile}
        details={details}
        specialtyStack={specialtyStack ?? []}
        caseStudies={caseStudies ?? []}
      />
    </>
  );
}
