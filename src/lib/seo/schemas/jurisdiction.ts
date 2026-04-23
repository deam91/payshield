// Article + BreadcrumbList JSON-LD for programmatic late-payment jurisdiction
// pages at /guides/late-payment/[country]. Keeps schema shape versioned in one
// place so all ~15 pages stay consistent.

import { toIsoDate } from "./article";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

interface JurisdictionSchemaInput {
  slug: string;
  country: string;
  headline: string;
  description: string;
}

export function buildJurisdictionArticleSchema(input: JurisdictionSchemaInput) {
  const url = `${SITE_URL}/guides/late-payment/${input.slug}`;
  const image = `${SITE_URL}/opengraph-image`;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: input.headline,
    description: input.description,
    image,
    datePublished: toIsoDate("2026-04-09"),
    dateModified: toIsoDate("2026-04-09"),
    author: {
      "@type": "Person",
      name: "Damian Diaz",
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
  };
}

export function buildJurisdictionBreadcrumb(slug: string, country: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Guides",
        item: `${SITE_URL}/guides/late-payment`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${country} late payment law`,
        item: `${SITE_URL}/guides/late-payment/${slug}`,
      },
    ],
  };
}
