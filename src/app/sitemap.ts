import { getAllPosts } from "@/lib/blog/loader";
import { getAllComparePages } from "@/lib/compare/loader";
import { getAllJurisdictions } from "@/lib/guides/late-payment";
import { getAllLegalDocs } from "@/lib/legal/loader";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

// Minimum bio length (in words) for a public profile to be eligible for
// inclusion in the sitemap. Matches the threshold used in
// `src/app/[slug]/page.tsx` to decide whether a profile is "thin" and should
// be noindexed. Including a noindexed URL in the sitemap is a signal-conflict
// — we filter them out here so the two stay consistent.
const MIN_BIO_WORDS_FOR_SITEMAP = 50;

function countWords(text: string | null | undefined): number {
  return (text ?? "").trim().split(/\s+/).filter(Boolean).length;
}

// Public marketing pages that are always in the sitemap.
function staticEntries(now: Date): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/tools`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/tools/demand-letter`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/tools/late-fee-calculator`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/compare`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/guides/late-payment`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/legal`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];
}

// Legal documents from `content/legal/*.md`.
function legalEntries(): MetadataRoute.Sitemap {
  return getAllLegalDocs().map((doc) => ({
    url: `${siteUrl}/legal/${doc.slug}`,
    lastModified: new Date(doc.lastUpdated),
    changeFrequency: "yearly" as const,
    priority: 0.4,
  }));
}

// Programmatic jurisdiction pages. One entry per row in
// content/late-payment-jurisdictions.json.
function jurisdictionEntries(now: Date): MetadataRoute.Sitemap {
  return getAllJurisdictions().map((j) => ({
    url: `${siteUrl}/guides/late-payment/${j.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
}

// Blog posts sourced from `content/blog/*.md` via the file-based loader.
// Drafts (frontmatter `draft: true`) are filtered out by getAllPosts().
function blogEntries(): MetadataRoute.Sitemap {
  return getAllPosts().map((post) => ({
    url: `${siteUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt ?? post.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
}

// Comparison and alternatives pages from `content/compare/*.md`.
function compareEntries(): MetadataRoute.Sitemap {
  return getAllComparePages().map((page) => ({
    url: `${siteUrl}/compare/${page.slug}`,
    lastModified: new Date(page.updatedAt ?? page.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
}

// Public freelancer profile pages. Thin profiles (bio < 50 words AND zero
// public case studies) are noindexed at the page level and therefore
// excluded here so the sitemap doesn't advertise pages that decline indexing.
async function profileEntries(now: Date): Promise<MetadataRoute.Sitemap> {
  const supabase = createAdminClient();

  const { data: details } = await supabase
    .from("profile_details")
    .select("user_id, bio, profile_url_slug")
    .not("profile_url_slug", "is", null);

  if (!details || details.length === 0) return [];

  const userIds = details.map((d) => d.user_id);
  const { data: caseStudies } = await supabase
    .from("case_studies")
    .select("user_id")
    .in("user_id", userIds)
    .eq("is_public", true);

  const hasCaseStudy = new Set((caseStudies ?? []).map((c) => c.user_id));

  return details
    .filter((d) => countWords(d.bio) >= MIN_BIO_WORDS_FOR_SITEMAP || hasCaseStudy.has(d.user_id))
    .map((d) => ({
      url: `${siteUrl}/${d.profile_url_slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // Profiles pull from Supabase. If that fails for any reason (network,
  // credentials, schema), we still want a valid sitemap — fall back to the
  // static entries rather than returning an error page to crawlers.
  let profiles: MetadataRoute.Sitemap = [];
  try {
    profiles = await profileEntries(now);
  } catch (error) {
    console.error("[sitemap] failed to load profiles", error);
  }

  return [
    ...staticEntries(now),
    ...blogEntries(),
    ...compareEntries(),
    ...jurisdictionEntries(now),
    ...legalEntries(),
    ...profiles,
  ];
}
