import { getAllLegalDocs, getLegalDocBySlug } from "@/lib/legal/loader";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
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
  return getAllLegalDocs().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const doc = getLegalDocBySlug(slug);
  if (!doc) {
    return { title: "Not found", robots: { index: false, follow: false } };
  }
  return {
    title: doc.title,
    description: doc.description,
    alternates: { canonical: `/legal/${slug}` },
    openGraph: {
      title: doc.title,
      description: doc.description,
      type: "article",
      url: `/legal/${slug}`,
    },
  };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function LegalDocPage({ params }: Props) {
  const { slug } = await params;
  const doc = getLegalDocBySlug(slug);
  if (!doc) notFound();

  const allDocs = getAllLegalDocs();

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="PayShield"
              width={24}
              height={24}
              className="size-6 rounded-[5px]"
            />
            <span className="font-semibold tracking-tight">PayShield</span>
            <span className="hidden rounded-sm border border-border/60 bg-background/80 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground sm:inline">
              /legal
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link href="/legal" className="transition-colors hover:text-foreground">
              ← All legal
            </Link>
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
          </nav>
        </div>
      </header>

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
            <Link href="/legal" className="hover:text-foreground">
              legal
            </Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{doc.slug}</span>
          </nav>

          <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            {doc.title}
          </h1>

          <p className="mt-6 text-lg text-muted-foreground">
            {doc.description}
          </p>

          <div className="mt-8 border-t border-border/60 pt-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>Last updated: </span>
            <time dateTime={doc.lastUpdated} className="text-foreground">
              {formatDate(doc.lastUpdated)}
            </time>
          </div>
        </div>
      </section>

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
                strong: ({ children, ...props }) => (
                  <strong className="font-semibold text-foreground" {...props}>
                    {children}
                  </strong>
                ),
                table: ({ children, ...props }) => (
                  <div className="mt-6 overflow-x-auto rounded-lg border border-border/60">
                    <table className="w-full border-collapse text-sm" {...props}>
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
                  <td className="border-b border-border/60 px-4 py-3 text-foreground/90" {...props}>
                    {children}
                  </td>
                ),
                hr: () => <hr className="my-12 border-0 border-t border-border/60" />,
              }}
            >
              {doc.content}
            </ReactMarkdown>
          </div>
        </article>
      </section>

      <section className="relative border-t border-border/60 bg-surface-low/20">
        <div className="mx-auto max-w-3xl px-6 py-12">
          <div className="mb-6 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
            <span className="inline-block h-px w-8 bg-primary/60" />
            Other legal documents
          </div>
          <ul className="divide-y divide-border/60 border-y border-border/60">
            {allDocs
              .filter((d) => d.slug !== doc.slug)
              .map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/legal/${d.slug}`}
                    className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-primary"
                  >
                    <span className="font-medium">{d.title}</span>
                    <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                      read →
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>

      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · legal · {new Date().getFullYear()}</span>
          <Link href="/" className="hover:text-foreground">
            ← home
          </Link>
        </div>
      </footer>
    </div>
  );
}
