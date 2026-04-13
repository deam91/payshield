import { JsonLd } from "@/lib/seo/JsonLd";
import { getAllJurisdictions } from "@/lib/guides/late-payment";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import { TrackedLink } from "@/components/analytics/tracked-link";
import Link from "next/link";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: {
    absolute: "Late Payment Laws by Country — Freelancer Guide Index",
  },
  description:
    "Statutory late payment interest, compensation fees, and enforcement procedures — country by country — for freelancers chasing unpaid B2B invoices.",
  alternates: { canonical: "/guides/late-payment" },
  openGraph: {
    title: "Late Payment Laws by Country",
    description:
      "Statutory late payment rules and enforcement procedures by country, written for freelancers.",
    type: "website",
    url: "/guides/late-payment",
  },
};

export default function GuidesLatePaymentIndexPage() {
  const jurisdictions = getAllJurisdictions();

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd
        id="ld-guides-late-payment-index"
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Late Payment Laws by Country",
          url: `${SITE_URL}/guides/late-payment`,
          description:
            "Country-by-country late payment law reference for freelancers.",
          hasPart: jurisdictions.map((j) => ({
            "@type": "Article",
            headline: `Late Payment Law in ${j.country}`,
            url: `${SITE_URL}/guides/late-payment/${j.slug}`,
          })),
        }}
      />
      <JsonLd
        id="ld-guides-late-payment-breadcrumb"
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: SITE_URL,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Guides",
              item: `${SITE_URL}/guides/late-payment`,
            },
          ],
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
              /guides
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link
              href="/tools"
              className="transition-colors hover:text-foreground"
            >
              Free tools
            </Link>
            <Link
              href="/blog"
              className="transition-colors hover:text-foreground"
            >
              Blog
            </Link>
            <Link
              href="/about"
              className="transition-colors hover:text-foreground"
            >
              About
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

      {/* ─── Header ────────────────────────────────────────────── */}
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
            <span className="text-foreground">guides / late-payment</span>
          </nav>

          <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Late payment laws, by country
          </h1>

          <p className="mt-6 text-lg text-muted-foreground">
            A plain-language reference to the statutory interest, compensation
            fees, and enforcement procedures that apply when a B2B client pays
            a freelancer late. {jurisdictions.length} jurisdictions covered.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            <TrackedLink
              href="/blog/late-payment-laws-by-country"
              eventName="guide_cta_click"
              eventCategory="content"
              eventLabel="overview_blog"
              className="rounded-sm border border-border/60 bg-surface-low/50 px-2 py-1 transition-colors hover:text-foreground"
            >
              ← Read the overview
            </TrackedLink>
            <TrackedLink
              href="/tools/late-fee-calculator"
              eventName="guide_cta_click"
              eventCategory="content"
              eventLabel="late_fee_calculator"
              className="rounded-sm border border-border/60 bg-surface-low/50 px-2 py-1 transition-colors hover:text-foreground"
            >
              Late-fee calculator
            </TrackedLink>
          </div>
        </div>
      </section>

      {/* ─── Jurisdiction list ─────────────────────────────────── */}
      <section className="relative">
        <div className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
          <ul className="divide-y divide-border/60 border-y border-border/60">
            {jurisdictions.map((j) => (
              <li key={j.slug}>
                <Link
                  href={`/guides/late-payment/${j.slug}`}
                  className="group flex items-center justify-between gap-4 py-6 transition-colors hover:text-primary"
                >
                  <div>
                    <div className="text-lg font-semibold tracking-tight text-foreground group-hover:text-primary">
                      {j.country}
                    </div>
                    <div className="mt-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                      {j.statuteShortName} · {j.effectiveRateHint}
                    </div>
                  </div>
                  <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                    read →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── Related reading ───────────────────────────────────── */}
      <section className="relative border-t border-border/60 bg-surface-low/20">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <div className="mb-6 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
            <span className="inline-block h-px w-8 bg-primary/60" />
            Related reading
          </div>
          <ul className="divide-y divide-border/60 border-y border-border/60">
            <li>
              <Link
                href="/blog/demand-letter-for-unpaid-invoices"
                className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-primary"
              >
                <span className="font-medium">
                  How to write a demand letter for unpaid invoices
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                  read →
                </span>
              </Link>
            </li>
            <li>
              <Link
                href="/blog/freelance-contract-template"
                className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-primary"
              >
                <span className="font-medium">
                  Freelance contract template — the complete guide
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                  read →
                </span>
              </Link>
            </li>
            <li>
              <Link
                href="/blog/client-wont-pay-escalation-playbook"
                className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-primary"
              >
                <span className="font-medium">
                  Client won&apos;t pay — the escalation playbook
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                  read →
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · guides · {new Date().getFullYear()}</span>
          <Link href="/blog" className="hover:text-foreground">
            visit the blog →
          </Link>
        </div>
      </footer>
    </div>
  );
}
