import { Reveal } from "@/app/(marketing)/_components/reveal";
import { StaggerGroup, StaggerItem } from "@/app/(marketing)/_components/stagger";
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
  title: "About PayShield - Built by freelancers tired of chasing late invoices",
  description:
    "PayShield is built by independent freelancers for independent freelancers. Learn who is behind the platform, why it exists, and what problem it solves.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About PayShield",
    description:
      "Built by independent freelancers for independent freelancers. Invoicing, contracts, proposals, and client portals in one place.",
    type: "website",
    url: "/about",
  },
};

const LAST_REVIEWED_ISO = "2026-04-09";
const LAST_REVIEWED_HUMAN = "April 2026";

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
  ],
};

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Damian Diaz",
  url: `${SITE_URL}/about`,
  jobTitle: "Founder",
  worksFor: {
    "@type": "Organization",
    name: "PayShield",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/logo.png`,
      width: 512,
      height: 512,
    },
  },
  sameAs: [
    // TODO: verify these URLs resolve before production ship.
    "https://www.linkedin.com/in/damian-diaz",
    "https://x.com/payshield",
  ],
  knowsAbout: [
    "Freelance invoicing",
    "Freelance contracts",
    "Freelance proposals",
    "Late payment recovery",
    "EU Directive 2011/7",
    "UK Late Payment of Commercial Debts Act 1998",
  ],
};

const aboutPageSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  url: `${SITE_URL}/about`,
  name: "About PayShield",
  description:
    "PayShield is built by independent freelancers for independent freelancers. Invoicing, contracts, proposals, projects, and client portals in one workspace.",
  inLanguage: "en",
  datePublished: LAST_REVIEWED_ISO,
  dateModified: LAST_REVIEWED_ISO,
  mainEntity: personSchema,
  publisher: {
    "@type": "Organization",
    name: "PayShield",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/logo.png`,
      width: 512,
      height: 512,
    },
  },
};

export default function AboutPage() {
  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd id="ld-about-breadcrumb" data={breadcrumbSchema} />
      <JsonLd id="ld-about-person" data={personSchema} />
      <JsonLd id="ld-about-page" data={aboutPageSchema} />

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
              /about
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link href="/" className="transition-colors hover:text-foreground">
              ← Back to home
            </Link>
            <Link href="/tools" className="transition-colors hover:text-foreground">
              Free tools
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/#waitlist"
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_24px_-6px] hover:shadow-primary"
            >
              Join beta <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative border-b border-border/60">
          <div className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
            <Reveal>
              <p className="mb-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                // about
              </p>
              <h1 className="mb-6 text-4xl font-semibold tracking-tight sm:text-5xl">
                Built by freelancers tired of chasing late invoices.
              </h1>
              <p className="text-lg leading-relaxed text-muted-foreground">
                PayShield is an all-in-one platform for independent freelancers -
                invoicing, contracts, proposals, projects, and token-based client
                portals in a single workspace. One subscription at $19/month.
                Zero platform fees on client payments.
              </p>
            </Reveal>
          </div>
        </section>

        <section className="relative border-b border-border/60 bg-surface-low/20">
          <div className="mx-auto max-w-3xl px-6 py-16">
            <Reveal className="mb-5">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Why PayShield exists
              </h2>
            </Reveal>
            <StaggerGroup as="div" staggerChildren={0.1}>
              <StaggerItem as="div">
                <p className="mb-4 text-base leading-relaxed text-muted-foreground">
                  Freelancers stitch together five or more separate tools - one for
                  invoices, one for contracts, one for proposals, one for project
                  tracking, one for client communication - and still get stiffed on
                  payments. The tools take a cut. The clients take their time. The
                  freelancer takes the hit.
                </p>
              </StaggerItem>
              <StaggerItem as="div">
                <p className="mb-4 text-base leading-relaxed text-muted-foreground">
                  PayShield replaces that stack with one workspace and zero platform
                  fees, and it is the only freelance OS built around the
                  late-payment problem from day one - with free public tools for
                  demand letters and statutory late-fee calculation under EU
                  Directive 2011/7 and the UK Late Payment of Commercial Debts Act
                  1998.
                </p>
              </StaggerItem>
              <StaggerItem as="div">
                <p className="text-base leading-relaxed text-muted-foreground">
                  The project is run by{" "}
                  <strong className="text-foreground">Damian Diaz</strong>, an
                  independent engineer who got tired of watching friends and
                  collaborators eat unpaid invoices. PayShield is built to be the
                  tool he wished existed.
                </p>
              </StaggerItem>
            </StaggerGroup>
          </div>
        </section>

        <section className="relative border-b border-border/60">
          <div className="mx-auto max-w-3xl px-6 py-16">
            <Reveal className="mb-6">
              <h2 className="mb-5 text-2xl font-semibold tracking-tight sm:text-3xl">
                Free tools for freelancers
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                The tools below are free, require no signup, and are kept public
                forever as a contribution to the independent-work community.
              </p>
            </Reveal>
            <StaggerGroup as="ul" className="space-y-4" staggerChildren={0.1}>
              <StaggerItem as="li">
                <Link
                  href="/tools/demand-letter"
                  className="text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Free Demand Letter Generator →
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">
                  Generate a professional demand letter for an unpaid freelance
                  invoice in 60 seconds. Five tones, downloadable PDF, no signup.
                </p>
              </StaggerItem>
              <StaggerItem as="li">
                <Link
                  href="/tools/late-fee-calculator"
                  className="text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Free Late-Fee Calculator →
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">
                  Calculate statutory late-payment interest under EU Directive
                  2011/7, UK LPCDA 1998, or common US contractual rules.
                </p>
              </StaggerItem>
            </StaggerGroup>
          </div>
        </section>

        <section className="relative">
          <div className="mx-auto max-w-3xl px-6 py-10 text-xs text-muted-foreground">
            <Reveal>
              <p>
                <strong className="text-foreground">
                  Last reviewed: {LAST_REVIEWED_HUMAN}
                </strong>{" "}
                by the PayShield team.
              </p>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · about · {new Date().getFullYear()}</span>
          <Link href="/tools" className="hover:text-foreground">
            free tools →
          </Link>
        </div>
      </footer>
    </div>
  );
}
