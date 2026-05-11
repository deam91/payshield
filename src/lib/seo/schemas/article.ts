// Article + BreadcrumbList JSON-LD builders for blog posts. Kept separate
// from the pages so schema shape is versioned in one place — if Google adds
// a new recommended field (e.g., `wordCount` becomes required), we change
// it here and every post picks it up.

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

/** Ensure a date string is full ISO 8601 with timezone (Google Rich Results requirement). */
export function toIsoDate(d: string): string {
  return d.includes("T") ? d : `${d}T00:00:00+00:00`;
}

interface ArticleSchemaInput {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  ogImage?: string;
  wordCount?: number;
}

export function buildArticleSchema(input: ArticleSchemaInput) {
  const url = `${SITE_URL}/blog/${input.slug}`;
  // Default image = Next's auto-generated OG for the route. Falls back to
  // the root OG if the route doesn't have its own opengraph-image.tsx yet.
  const image = input.ogImage ?? `${url}/opengraph-image`;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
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

export function buildBlogBreadcrumb(slug: string, title: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: `${SITE_URL}/blog/${slug}`,
      },
    ],
  };
}

export interface HowToStep {
  name: string;
  text: string;
}

export interface HowToSchemaInput {
  name: string;
  description: string;
  steps: HowToStep[];
  slug: string;
}

export function buildHowToSchema(input: HowToSchemaInput) {
  const url = `${SITE_URL}/blog/${input.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: input.name,
    description: input.description,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    step: input.steps.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export interface FaqSchemaInput {
  slug: string;
  faqs: Array<{ question: string; answer: string }>;
}

export function buildFaqSchema(input: FaqSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${SITE_URL}/blog/${input.slug}#faq`,
    mainEntity: input.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}

export interface DatasetSchemaInput {
  slug: string;
  name: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  keywords?: string[];
  measurementTechnique?: string;
  variableMeasured?: string;
}

export function buildDatasetSchema(input: DatasetSchemaInput) {
  const url = `${SITE_URL}/blog/${input.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${url}#dataset`,
    name: input.name,
    description: input.description,
    url,
    isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by/4.0/",
    datePublished: toIsoDate(input.publishedAt),
    dateModified: toIsoDate(input.updatedAt ?? input.publishedAt),
    creator: {
      "@type": "Person",
      name: input.author,
      url: `${SITE_URL}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: "PayShield",
      url: SITE_URL,
    },
    ...(input.keywords?.length ? { keywords: input.keywords } : {}),
    ...(input.measurementTechnique
      ? { measurementTechnique: input.measurementTechnique }
      : {}),
    ...(input.variableMeasured
      ? { variableMeasured: input.variableMeasured }
      : {}),
  };
}

export function buildBlogIndexSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "PayShield Blog",
    url: `${SITE_URL}/blog`,
    description:
      "Practical guides for independent freelancers — late payments, demand letters, contracts, and the business side of going solo.",
    publisher: {
      "@type": "Organization",
      name: "PayShield",
      url: SITE_URL,
    },
  };
}
