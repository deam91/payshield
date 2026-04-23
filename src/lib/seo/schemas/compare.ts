// Article + BreadcrumbList JSON-LD for comparison and alternatives pages at
// /compare/[slug]. Same pattern as the blog and jurisdiction schemas.

import { toIsoDate } from "./article";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

interface CompareSchemaInput {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  wordCount?: number;
}

export function buildCompareArticleSchema(input: CompareSchemaInput) {
  const url = `${SITE_URL}/compare/${input.slug}`;
  const image = `${SITE_URL}/opengraph-image`;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: input.title,
    description: input.description,
    image,
    datePublished: toIsoDate(input.publishedAt),
    dateModified: toIsoDate(input.updatedAt ?? input.publishedAt),
    author: {
      "@type": "Person",
      name: input.author,
      url: `${SITE_URL}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: "PayShield",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
      },
    },
    ...(input.wordCount ? { wordCount: input.wordCount } : {}),
  };
}

export function buildCompareBreadcrumb(slug: string, title: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Compare",
        item: `${SITE_URL}/compare`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: `${SITE_URL}/compare/${slug}`,
      },
    ],
  };
}
