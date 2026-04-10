import { getAllComparePages } from "@/lib/compare/loader";
import { JsonLd } from "@/lib/seo/JsonLd";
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

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: "Compare PayShield — Honest Comparisons with Bonsai, HoneyBook, FreshBooks",
  description:
    "Side-by-side comparisons of PayShield vs other freelance platforms. Honest tables, real pros and cons, and who each tool is actually built for.",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "Compare PayShield — Honest Comparisons",
    description:
      "Side-by-side comparisons of PayShield vs other freelance platforms.",
    url: "/compare",
  },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ComparePage() {
  const pages = getAllComparePages();

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd
        id="ld-compare-index"
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "PayShield Comparisons",
          url: `${SITE_URL}/compare`,
          description: metadata.description,
          publisher: {
            "@type": "Organization",
            name: "PayShield",
            url: SITE_URL,
          },
        }}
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

      {/* ─── Page header ──────────────────────────────────────── */}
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
            <span className="text-foreground">compare</span>
          </nav>

          <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Comparisons
          </h1>

          <p className="mt-6 text-lg text-muted-foreground">
            Honest, side-by-side comparisons of PayShield with other freelance
            platforms. We built PayShield, so we&apos;re biased — but we try to
            be fair about where each tool wins.
          </p>
        </div>
      </section>

      {/* ─── Comparison list ──────────────────────────────────── */}
      <section className="relative">
        <div className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
          {pages.length === 0 ? (
            <p className="text-muted-foreground">
              No comparisons published yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/60 border-y border-border/60">
              {pages.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`/compare/${page.slug}`}
                    className="group flex flex-col gap-2 py-8 transition-colors hover:text-primary sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <div className="flex-1">
                      <h2 className="text-xl font-semibold tracking-tight group-hover:text-primary">
                        {page.title}
                      </h2>
                      <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                        {page.description}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                      <time dateTime={page.publishedAt}>
                        {formatDate(page.publishedAt)}
                      </time>
                      <span className="text-primary">read →</span>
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
          <span>// payshield · compare · {new Date().getFullYear()}</span>
          <Link href="/blog" className="hover:text-foreground">
            ← blog
          </Link>
        </div>
      </footer>
    </div>
  );
}
