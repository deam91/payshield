import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import readingTime from "reading-time";

// File-based blog loader. Reads `content/blog/*.md`, parses frontmatter with
// gray-matter, and returns typed posts. Runs at build time (and in dev on
// every request) in the Node runtime — the pages that call this must NOT
// opt into the edge runtime.
//
// Adding a new post: drop a `.md` file into `content/blog/` with the
// frontmatter shape below. No registration step — `getAllPosts()` picks it
// up automatically on next build.

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export interface BlogPostFrontmatter {
  title: string;
  // Optional: shorter title used for the HTML <title> tag and OG/Twitter
  // cards when the display title is too long for SERPs (~60 chars). Falls
  // back to `title` if unset.
  seoTitle?: string;
  description: string;
  publishedAt: string; // ISO date (YYYY-MM-DD)
  updatedAt?: string; // ISO date
  author: string;
  tags?: string[];
  // Optional: explicit OG image override. Defaults to the post's auto-generated
  // /opengraph-image route.
  ogImage?: string;
  // Optional: hide from listings/sitemap without deleting the file. Useful
  // for drafts checked into the repo.
  draft?: boolean;
  // Optional: emit a HowTo JSON-LD block in addition to Article. Used on
  // step-by-step guides (contract template, escalation playbook) to earn
  // rich results in Google.
  howTo?: {
    name: string;
    description: string;
    steps: Array<{ name: string; text: string }>;
  };
  // Optional: emit a FAQPage JSON-LD block. The post's markdown should mirror
  // these Q&A pairs as visible content — schema without on-page content is a
  // Google guideline violation.
  faqs?: Array<{ question: string; answer: string }>;
  // Optional: emit a Dataset JSON-LD block. Use for posts whose primary value
  // is a curated/original quantitative table (benchmark posts, rate surveys).
  dataset?: {
    name: string;
    description: string;
    keywords?: string[];
    measurementTechnique?: string;
    variableMeasured?: string;
  };
}

export interface BlogPost extends BlogPostFrontmatter {
  slug: string;
  content: string;
  readingTimeMinutes: number;
  readingTimeText: string;
}

export interface BlogPostSummary extends BlogPostFrontmatter {
  slug: string;
  readingTimeMinutes: number;
  readingTimeText: string;
}

function readPostFile(fileName: string): BlogPost | null {
  const fullPath = path.join(BLOG_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  // Minimal validation — the fields below are load-bearing for SEO, so we
  // fail loudly at build time rather than silently ship a broken post.
  const required: Array<keyof BlogPostFrontmatter> = [
    "title",
    "description",
    "publishedAt",
    "author",
  ];
  for (const key of required) {
    if (!data[key]) {
      throw new Error(
        `[blog] Post "${fileName}" is missing required frontmatter field "${key}"`,
      );
    }
  }

  const frontmatter = data as BlogPostFrontmatter;
  if (frontmatter.draft) return null;

  const stats = readingTime(content);
  const slug = fileName.replace(/\.mdx?$/, "");

  return {
    ...frontmatter,
    slug,
    content,
    readingTimeMinutes: Math.max(1, Math.round(stats.minutes)),
    readingTimeText: stats.text,
  };
}

function listPostFiles(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((name) => name.endsWith(".md") || name.endsWith(".mdx"));
}

export function getAllPosts(): BlogPostSummary[] {
  const posts = listPostFiles()
    .map((file) => readPostFile(file))
    .filter((p): p is BlogPost => p !== null)
    .map(({ content: _content, ...rest }) => rest)
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));

  return posts;
}

export function getPostBySlug(slug: string): BlogPost | null {
  for (const file of listPostFiles()) {
    if (file.replace(/\.mdx?$/, "") === slug) {
      return readPostFile(file);
    }
  }
  return null;
}

// Related posts = same tag overlap, excluding the current post.
export function getRelatedPosts(slug: string, limit = 3): BlogPostSummary[] {
  const current = getPostBySlug(slug);
  if (!current) return [];
  const currentTags = new Set(current.tags ?? []);

  return getAllPosts()
    .filter((p) => p.slug !== slug)
    .map((p) => {
      const overlap = (p.tags ?? []).filter((t) => currentTags.has(t)).length;
      return { post: p, score: overlap };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.post);
}
