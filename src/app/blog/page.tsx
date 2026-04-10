import { getAllPosts } from "@/lib/blog/loader";
import { JsonLd } from "@/lib/seo/JsonLd";
import { buildBlogIndexSchema } from "@/lib/seo/schemas/article";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Freelance Finance, Late Payments & Contracts",
  description:
    "Practical guides and free resources for freelancers: late payments, demand letters, contracts, project management, and the business side of going solo.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "PayShield Blog — Freelance Finance, Late Payments & Contracts",
    description:
      "Practical guides for independent freelancers from the team building PayShield.",
    type: "website",
    url: "/blog",
  },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function BlogIndexPage() {
  const posts = getAllPosts();

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd id="ld-blog-index" data={buildBlogIndexSchema()} />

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
              /blog
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link href="/" className="transition-colors hover:text-foreground">
              ← Back to home
            </Link>
            <Link href="/tools" className="transition-colors hover:text-foreground">
              Free tools
            </Link>
            <Link href="/blog" className="text-foreground">
              Blog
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

      {/* ─── Hero ──────────────────────────────────────────────── */}
      <section className="relative border-b border-border/60">
        <div className="mx-auto max-w-7xl px-6 pt-20 pb-14 sm:pt-28 sm:pb-16">
          <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
            <span className="inline-block h-px w-8 bg-primary/60" />
            // 00 · the playbook
          </div>
          <h1 className="max-w-3xl text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Guides for freelancers who
            <br />
            <span className="text-primary">take their business seriously</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Practical, no-fluff writing on the parts of freelancing nobody
            warns you about — chasing late payments, writing demand letters,
            structuring contracts, and protecting the work.
          </p>

          <Link
            href="/guides/late-payment"
            className="mt-8 inline-flex max-w-2xl items-start justify-between gap-4 rounded-lg border border-border/60 bg-surface-low/40 px-5 py-4 transition-colors hover:border-primary/60 hover:bg-surface-low/60"
          >
            <div>
              <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                // reference guide
              </div>
              <div className="mt-1.5 text-sm font-semibold text-foreground sm:text-base">
                Looking for country-specific late payment law?
              </div>
              <div className="mt-1 text-xs text-muted-foreground sm:text-sm">
                See the 15-jurisdiction reference guide — statutes, rates,
                flat fees, and enforcement, side-by-side.
              </div>
            </div>
            <span className="shrink-0 self-center font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-primary">
              open →
            </span>
          </Link>
        </div>
      </section>

      {/* ─── Posts list ────────────────────────────────────────── */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-6 py-16 sm:py-20">
          {posts.length === 0 ? (
            <p className="font-[family-name:var(--font-tech-mono)] text-sm text-muted-foreground">
              // no posts yet — first guide shipping this week
            </p>
          ) : (
            <ul className="divide-y divide-border/60 border-y border-border/60">
              {posts.map((post, i) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="group grid grid-cols-1 gap-4 py-8 transition-colors hover:bg-surface-low/40 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:gap-8 sm:px-4"
                  >
                    <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:pt-1.5">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xl font-semibold tracking-tight transition-colors group-hover:text-primary sm:text-2xl">
                        {post.title}
                      </h2>
                      <p className="mt-2 text-base leading-relaxed text-muted-foreground sm:text-lg">
                        {post.description}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span>{formatDate(post.publishedAt)}</span>
                        <span aria-hidden>·</span>
                        <span>{post.readingTimeMinutes} min read</span>
                        {post.tags && post.tags.length > 0 && (
                          <>
                            <span aria-hidden>·</span>
                            <span className="text-primary/80">
                              #{post.tags[0]}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-primary sm:pt-2">
                      read →
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · blog · {new Date().getFullYear()}</span>
          <div className="flex gap-6">
            <Link href="/tools" className="hover:text-foreground">
              free tools
            </Link>
            <Link href="/about" className="hover:text-foreground">
              about
            </Link>
            <Link href="/" className="hover:text-foreground">
              ← back to home
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
