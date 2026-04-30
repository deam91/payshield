import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const LEGAL_DIR = path.join(process.cwd(), "content", "legal");

export interface LegalDocFrontmatter {
  title: string;
  description: string;
  lastUpdated: string;
}

export interface LegalDoc extends LegalDocFrontmatter {
  slug: string;
  content: string;
}

export interface LegalDocSummary extends LegalDocFrontmatter {
  slug: string;
}

const DISPLAY_ORDER = ["legal-notice", "terms", "privacy", "cookies"];

function readDoc(fileName: string): LegalDoc {
  const fullPath = path.join(LEGAL_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  const required: Array<keyof LegalDocFrontmatter> = [
    "title",
    "description",
    "lastUpdated",
  ];
  for (const key of required) {
    if (!data[key]) {
      throw new Error(
        `[legal] Doc "${fileName}" is missing required frontmatter field "${key}"`,
      );
    }
  }

  return {
    ...(data as LegalDocFrontmatter),
    slug: fileName.replace(/\.md$/, ""),
    content,
  };
}

function listFiles(): string[] {
  if (!fs.existsSync(LEGAL_DIR)) return [];
  return fs.readdirSync(LEGAL_DIR).filter((f) => f.endsWith(".md"));
}

export function getAllLegalDocs(): LegalDocSummary[] {
  const docs = listFiles().map((file) => {
    const { content: _content, ...rest } = readDoc(file);
    return rest;
  });

  return docs.sort((a, b) => {
    const ai = DISPLAY_ORDER.indexOf(a.slug);
    const bi = DISPLAY_ORDER.indexOf(b.slug);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

export function getLegalDocBySlug(slug: string): LegalDoc | null {
  for (const file of listFiles()) {
    if (file.replace(/\.md$/, "") === slug) {
      return readDoc(file);
    }
  }
  return null;
}
