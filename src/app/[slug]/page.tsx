import { PublicProfilePage } from "@/components/public/public-profile-page";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ slug: string }>;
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
    return { title: "Profile not found" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, business_name")
    .eq("id", details.user_id)
    .maybeSingle();

  const name = profile?.display_name ?? profile?.business_name ?? "Freelancer";
  const title = `${name} — Freelancer Profile`;
  const description = details.bio ?? `View ${name}'s freelancer profile on PayShield.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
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

  return (
    <PublicProfilePage
      profile={profile}
      details={details}
      specialtyStack={specialtyStack ?? []}
      caseStudies={caseStudies ?? []}
    />
  );
}
