// Article + BreadcrumbList JSON-LD builders for blog posts. Kept separate
// from the pages so schema shape is versioned in one place — if Google adds
// a new recommended field (e.g., `wordCount` becomes required), we change
// it here and every post picks it up.

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

interface ArticleSchemaInput {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  ogImage?: string;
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
    datePublished: input.publishedAt,
    dateModified: input.updatedAt ?? input.publishedAt,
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
