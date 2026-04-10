import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import readingTime from "reading-time";

// File-based comparison page loader. Reads `content/compare/*.md`, parses
// frontmatter, and returns typed entries. Works identically to the blog
// loader — drop a `.md` file in, it shows up on next build.

const COMPARE_DIR = path.join(process.cwd(), "content", "compare");

export interface ComparePageFrontmatter {
  title: string;
  seoTitle?: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  tags?: string[];
  draft?: boolean;
}

export interface ComparePage extends ComparePageFrontmatter {
  slug: string;
  content: string;
  readingTimeMinutes: number;
  readingTimeText: string;
}

export interface ComparePageSummary extends ComparePageFrontmatter {
  slug: string;
  readingTimeMinutes: number;
  readingTimeText: string;
}

function readCompareFile(fileName: string): ComparePage | null {
  const fullPath = path.join(COMPARE_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  const required: Array<keyof ComparePageFrontmatter> = [
    "title",
    "description",
    "publishedAt",
    "author",
  ];
  for (const key of required) {
    if (!data[key]) {
      throw new Error(
        `[compare] Page "${fileName}" is missing required frontmatter field "${key}"`,
      );
    }
  }

  const frontmatter = data as ComparePageFrontmatter;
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

function listCompareFiles(): string[] {
  if (!fs.existsSync(COMPARE_DIR)) return [];
  return fs
    .readdirSync(COMPARE_DIR)
    .filter((name) => name.endsWith(".md") || name.endsWith(".mdx"));
}

export function getAllComparePages(): ComparePageSummary[] {
  return listCompareFiles()
    .map((file) => readCompareFile(file))
    .filter((p): p is ComparePage => p !== null)
    .map(({ content: _content, ...rest }) => rest)
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
}

export function getComparePageBySlug(slug: string): ComparePage | null {
  for (const file of listCompareFiles()) {
    if (file.replace(/\.mdx?$/, "") === slug) {
      return readCompareFile(file);
    }
  }
  return null;
}
