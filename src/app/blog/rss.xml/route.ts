import { getAllPosts } from "@/lib/blog/loader";

// RSS 2.0 feed for the PayShield blog. Served as a Route Handler — Next
// caches it by default (not request-time), so rebuilding the site
// republishes the feed. If we ever add draft post previews or tag-filtered
// feeds, switch to a dynamic route with revalidation.

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const posts = getAllPosts();
  const lastBuild =
    posts.length > 0 ? new Date(posts[0].publishedAt) : new Date();

  const items = posts
    .map((post) => {
      const url = `${SITE_URL}/blog/${post.slug}`;
      const pubDate = new Date(post.publishedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(post.description)}</description>
      <pubDate>${pubDate}</pubDate>
      <author>noreply@payshield.app (${escapeXml(post.author)})</author>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>PayShield Blog</title>
    <link>${SITE_URL}/blog</link>
    <description>Practical guides for independent freelancers — late payments, demand letters, contracts, and the business side of going solo.</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
