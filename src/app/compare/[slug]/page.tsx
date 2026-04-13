import {
  getAllComparePages,
  getComparePageBySlug,
} from "@/lib/compare/loader";
import { JsonLd } from "@/lib/seo/JsonLd";
import {
  buildCompareArticleSchema,
  buildCompareBreadcrumb,
} from "@/lib/seo/schemas/compare";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import { TrackedLink } from "@/components/analytics/tracked-link";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllComparePages().map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getComparePageBySlug(slug);
  if (!page) {
    return {
      title: "Comparison not found",
      robots: { index: false, follow: false },
    };
  }

  const metaTitle = page.seoTitle ?? page.title;
  return {
    title: metaTitle,
    description: page.description,
    alternates: { canonical: `/compare/${slug}` },
    openGraph: {
      title: metaTitle,
      description: page.description,
      type: "article",
      url: `/compare/${slug}`,
      publishedTime: page.publishedAt,
      modifiedTime: page.updatedAt ?? page.publishedAt,
      authors: [page.author],
      tags: page.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: page.description,
    },
  };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function CompareSlugPage({ params }: Props) {
  const { slug } = await params;
  const page = getComparePageBySlug(slug);
  if (!page) notFound();

  const allPages = getAllComparePages().filter((p) => p.slug !== slug);

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd
        id={`ld-compare-${slug}`}
        data={buildCompareArticleSchema({
          slug,
          title: page.title,
          description: page.description,
          publishedAt: page.publishedAt,
          updatedAt: page.updatedAt,
          author: page.author,
          wordCount: page.content.split(/\s+/).filter(Boolean).length,
        })}
      />
      <JsonLd
        id={`ld-breadcrumb-${slug}`}
        data={buildCompareBreadcrumb(slug, page.title)}
      />

      {/* ─── Top bar ───────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="size-6 rounded-[5px]"
              aria-hidden
            />
            <span className="font-semibold tracking-tight">PayShield</span>
            <span className="hidden rounded-sm border border-border/60 bg-background/80 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground sm:inline">
              /compare
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link
              href="/blog"
              className="transition-colors hover:text-foreground"
            >
              Blog
            </Link>
            <Link
              href="/tools"
              className="transition-colors hover:text-foreground"
            >
              Free tools
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90"
            >
              Sign in <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Article header ────────────────────────────────────── */}
      <section className="relative border-b border-border/60">
        <div className="mx-auto max-w-3xl px-6 pt-16 pb-10 sm:pt-24">
          <nav
            aria-label="Breadcrumb"
            className="mb-8 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground"
          >
            <Link href="/" className="hover:text-foreground">
              home
            </Link>
            <span className="mx-2">/</span>
            <Link href="/compare" className="hover:text-foreground">compare</Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{page.slug}</span>
          </nav>

          <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            {page.title}
          </h1>

          <p className="mt-6 text-lg text-muted-foreground">
            {page.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/60 pt-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>
              By <span className="text-foreground">{page.author}</span>
            </span>
            <span aria-hidden>·</span>
            <time dateTime={page.publishedAt}>
              {formatDate(page.publishedAt)}
            </time>
            <span aria-hidden>·</span>
            <span>{page.readingTimeMinutes} min read</span>
            {page.updatedAt && (
              <>
                <span aria-hidden>·</span>
                <span className="text-primary/80">
                  updated {formatDate(page.updatedAt)}
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ─── Article body ──────────────────────────────────────── */}
      <section className="relative">
        <article className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
          <div className="prose-article">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[
                rehypeSlug,
                [
                  rehypeAutolinkHeadings,
                  {
                    behavior: "wrap",
                    properties: {
                      className: "heading-anchor",
                      ariaLabel: "Link to section",
                    },
                  },
                ],
              ]}
              components={{
                h2: ({ children, ...props }) => (
                  <h2
                    className="mt-14 scroll-mt-20 text-3xl font-semibold leading-tight tracking-tight first:mt-0"
                    {...props}
                  >
                    {children}
                  </h2>
                ),
                h3: ({ children, ...props }) => (
                  <h3
                    className="mt-10 scroll-mt-20 text-xl font-semibold leading-snug tracking-tight"
                    {...props}
                  >
                    {children}
                  </h3>
                ),
                p: ({ children, ...props }) => (
                  <p
                    className="mt-5 text-base leading-[1.75] text-foreground/90"
                    {...props}
                  >
                    {children}
                  </p>
                ),
                a: ({ children, href, ...props }) => {
                  const isExternal =
                    typeof href === "string" && /^https?:\/\//.test(href);
                  if (isExternal) {
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:decoration-primary"
                        {...props}
                      >
                        {children}
                      </a>
                    );
                  }
                  return (
                    <Link
                      href={href ?? "#"}
                      className="text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:decoration-primary"
                    >
                      {children}
                    </Link>
                  );
                },
                ul: ({ children, ...props }) => (
                  <ul
                    className="mt-5 list-disc space-y-2 pl-6 text-base leading-[1.75] text-foreground/90 marker:text-primary/60"
                    {...props}
                  >
                    {children}
                  </ul>
                ),
                ol: ({ children, ...props }) => (
                  <ol
                    className="mt-5 list-decimal space-y-2 pl-6 text-base leading-[1.75] text-foreground/90 marker:text-primary/60"
                    {...props}
                  >
                    {children}
                  </ol>
                ),
                blockquote: ({ children, ...props }) => (
                  <blockquote
                    className="mt-6 border-l-2 border-primary/60 bg-surface-low/40 py-4 pl-5 pr-4 text-base italic text-foreground/80"
                    {...props}
                  >
                    {children}
                  </blockquote>
                ),
                code: ({ children, ...props }) => (
                  <code
                    className="rounded-sm bg-surface-low/70 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[0.9em] text-primary"
                    {...props}
                  >
                    {children}
                  </code>
                ),
                pre: ({ children, ...props }) => (
                  <pre
                    className="mt-6 overflow-x-auto rounded-lg border border-border/60 bg-surface-low/70 p-5 font-[family-name:var(--font-tech-mono)] text-[12px] leading-relaxed"
                    {...props}
                  >
                    {children}
                  </pre>
                ),
                hr: () => (
                  <hr className="my-12 border-0 border-t border-border/60" />
                ),
                strong: ({ children, ...props }) => (
                  <strong className="font-semibold text-foreground" {...props}>
                    {children}
                  </strong>
                ),
                table: ({ children, ...props }) => (
                  <div className="mt-6 overflow-x-auto rounded-lg border border-border/60">
                    <table
                      className="w-full border-collapse text-sm"
                      {...props}
                    >
                      {children}
                    </table>
                  </div>
                ),
                th: ({ children, ...props }) => (
                  <th
                    className="border-b border-border/60 bg-surface-low/50 px-4 py-2.5 text-left font-[family-name:var(--font-tech-mono)] text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
                    {...props}
                  >
                    {children}
                  </th>
                ),
                td: ({ children, ...props }) => (
                  <td
                    className="border-b border-border/60 px-4 py-3 text-foreground/90"
                    {...props}
                  >
                    {children}
                  </td>
                ),
              }}
            >
              {page.content}
            </ReactMarkdown>
          </div>

          {/* ─── End-of-article CTA ─────────────────────────────── */}
          <aside className="mt-16 rounded-xl border border-border/60 bg-surface-low/40 p-8">
            <div className="mb-3 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-6 bg-primary/60" />
              Stop chasing payments manually
            </div>
            <h3 className="text-2xl font-semibold tracking-tight">
              PayShield sends the reminders so you don&apos;t have to.
            </h3>
            <p className="mt-3 text-muted-foreground">
              Friendly nudge → first reminder → second reminder → demand letter
              → final notice. Automatic, on the right day, every time.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <TrackedLink
                href="/#pricing"
                eventName="compare_cta_click"
                eventCategory="content"
                eventLabel="see_pricing"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90"
              >
                See pricing <span aria-hidden>→</span>
              </TrackedLink>
              <TrackedLink
                href="/tools"
                eventName="compare_cta_click"
                eventCategory="content"
                eventLabel="free_tools"
                className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-background px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-muted-foreground transition-all hover:text-foreground"
              >
                Try the free tools
              </TrackedLink>
            </div>
          </aside>
        </article>
      </section>

      {/* ─── More comparisons ─────────────────────────────────── */}
      {allPages.length > 0 && (
        <section className="relative border-t border-border/60 bg-surface-low/20">
          <div className="mx-auto max-w-3xl px-6 py-16">
            <div className="mb-6 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              More comparisons
            </div>
            <ul className="divide-y divide-border/60 border-y border-border/60">
              {allPages.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/compare/${p.slug}`}
                    className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-primary"
                  >
                    <span className="font-medium">{p.title}</span>
                    <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                      read →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · compare · {new Date().getFullYear()}</span>
          <Link href="/blog" className="hover:text-foreground">
            ← blog
          </Link>
        </div>
      </footer>
    </div>
  );
}
