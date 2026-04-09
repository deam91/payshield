import { Reveal } from "@/app/(marketing)/_components/reveal";
import { StaggerGroup, StaggerItem } from "@/app/(marketing)/_components/stagger";
import { JsonLd } from "@/lib/seo/JsonLd";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { LateFeeCalculatorTool } from "./_components/late-fee-calculator-tool";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: "Free Late-Fee Calculator for Freelancers - PayShield",
  description:
    "Calculate statutory late-payment interest under EU Directive 2011/7, UK LPCDA 1998, or common US contractual rules. Free, no signup. See exactly what your client owes.",
  alternates: { canonical: "/tools/late-fee-calculator" },
  openGraph: {
    title: "Free Late-Fee Calculator for Freelancers",
    description:
      "Statutory late-payment interest for unpaid freelance invoices. EU / UK / US. Free, no signup.",
    type: "website",
    url: "/tools/late-fee-calculator",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Late-Fee Calculator for Freelancers",
    description:
      "Statutory late-payment interest for unpaid freelance invoices. EU / UK / US. Free, no signup.",
  },
};

const softwareApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "PayShield Late-Fee Calculator",
  url: `${SITE_URL}/tools/late-fee-calculator`,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  description:
    "Free late-payment interest calculator for freelancers. Computes statutory interest under EU Directive 2011/7, UK LPCDA 1998, and common US contractual rules.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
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

// ISO date when the statute summaries and FAQ content on this page were
// last human-reviewed. Late-payment law changes rarely but when it does
// the impact is material - update on any change to rates, fees, or scope.
const LAST_REVIEWED_ISO = "2026-04-08";
const LAST_REVIEWED_HUMAN = "April 2026";

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Tools", item: `${SITE_URL}/tools` },
    {
      "@type": "ListItem",
      position: 3,
      name: "Late-Fee Calculator",
      item: `${SITE_URL}/tools/late-fee-calculator`,
    },
  ],
};

const LATE_FEE_FAQS: { q: string; a: string }[] = [
  {
    q: "How much late-payment interest can a freelancer legally charge?",
    a: "It depends on your jurisdiction. In the EU, Directive 2011/7 entitles creditors to at least 8 percentage points above the European Central Bank reference rate, plus a €40 fixed fee. In the UK, LPCDA 1998 allows the Bank of England base rate plus 8 percentage points plus a tiered fixed fee. In the US, late fees are contract-governed and must comply with state usury caps.",
  },
  {
    q: "What is the EU statutory late-payment interest rate?",
    a: "Under EU Directive 2011/7 on combating late payment in commercial transactions, the statutory rate is at least 8 percentage points above the European Central Bank reference rate. Creditors are also entitled to a minimum fixed recovery fee of €40 per overdue invoice, without the need for a prior reminder.",
  },
  {
    q: "What does the UK Late Payment of Commercial Debts Act 1998 allow freelancers to charge?",
    a: "LPCDA 1998 allows UK B2B creditors to charge the Bank of England base rate plus 8 percentage points as statutory interest on overdue invoices. It also allows a tiered fixed recovery fee: £40 for invoices up to £999.99, £70 for invoices from £1,000 to £9,999.99, and £100 for invoices of £10,000 or more.",
  },
  {
    q: "Can US freelancers charge statutory late fees?",
    a: "The United States has no single federal late-payment statute equivalent to EU Directive 2011/7 or UK LPCDA 1998. US late fees are almost always governed by the contract between the parties, and the enforceable rate is capped by each state's usury laws. Always check your state's usury cap before setting a rate.",
  },
  {
    q: "Does interest compound daily on unpaid invoices?",
    a: "It depends on the law and the contract. EU Directive 2011/7 does not explicitly mandate compounding, so most EU courts apply simple interest unless the contract states otherwise. In the UK, LPCDA 1998 interest is simple by default. The PayShield calculator supports both simple and daily-compounding modes so you can match your contract.",
  },
  {
    q: "What is the difference between contractual and statutory late fees?",
    a: "A contractual late fee is whatever rate both parties agreed to in the signed contract. A statutory late fee is the rate a jurisdiction grants creditors by default when no contract rate is specified (or when the statutory rate is higher). EU and UK creditors can claim statutory interest even if the contract is silent on late fees.",
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: LATE_FEE_FAQS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

const techArticleSchema = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "Free Late-Fee Calculator for Freelancers",
  description:
    "Free calculator and reference guide for statutory late-payment interest under EU Directive 2011/7, UK LPCDA 1998, and US contractual rules.",
  url: `${SITE_URL}/tools/late-fee-calculator`,
  inLanguage: "en",
  proficiencyLevel: "Beginner",
  datePublished: LAST_REVIEWED_ISO,
  dateModified: LAST_REVIEWED_ISO,
  author: {
    "@type": "Organization",
    name: "PayShield",
    url: SITE_URL,
  },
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
  about: [
    { "@type": "Thing", name: "Late payment interest" },
    { "@type": "Thing", name: "EU Directive 2011/7" },
    { "@type": "Thing", name: "UK Late Payment of Commercial Debts Act 1998" },
    { "@type": "Thing", name: "Statutory interest" },
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to calculate statutory late-payment interest on an unpaid invoice",
  description:
    "Calculate the exact statutory late-payment interest owed on an overdue freelance invoice under EU, UK, or US rules.",
  totalTime: "PT1M",
  tool: [{ "@type": "HowToTool", name: "PayShield Late-Fee Calculator" }],
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Pick the jurisdiction",
      text: "Choose the legal framework that applies to your contract: EU Directive 2011/7, UK LPCDA 1998, or US contractual.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Enter the invoice amount",
      text: "Enter the unpaid invoice amount in its original currency.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Enter the due date",
      text: "Enter the date the invoice was originally due so the calculator can count the days overdue.",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Review the breakdown",
      text: "See the statutory interest rate, the daily interest accrual, any fixed recovery fee, and the total owed.",
    },
  ],
};

export default function LateFeeCalculatorPage() {
  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <style>{`
        .tech-grid {
          background-image:
            linear-gradient(to right, rgba(184, 195, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(184, 195, 255, 0.055) 1px, transparent 1px);
          background-size: 56px 56px;
        }
        .tech-grid-mask {
          -webkit-mask-image: radial-gradient(ellipse 90% 60% at 50% 30%, black 35%, transparent 80%);
                  mask-image: radial-gradient(ellipse 90% 60% at 50% 30%, black 35%, transparent 80%);
        }
        .mesh {
          background:
            radial-gradient(ellipse 60% 40% at 20% 0%, rgba(184, 195, 255, 0.16), transparent 60%),
            radial-gradient(ellipse 70% 50% at 85% 10%, rgba(109, 113, 232, 0.18), transparent 65%),
            radial-gradient(ellipse 80% 60% at 50% 100%, rgba(184, 195, 255, 0.08), transparent 70%);
        }
        .scanline::before {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            to bottom,
            rgba(255, 255, 255, 0.012) 0px,
            rgba(255, 255, 255, 0.012) 1px,
            transparent 1px,
            transparent 3px
          );
          pointer-events: none;
        }
        .glow-primary {
          box-shadow: 0 0 80px -10px rgba(184, 195, 255, 0.25);
        }
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .caret { animation: blink 1.1s step-end infinite; }
        @keyframes fade-up {
          0% { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fade-up 0.9s cubic-bezier(0.2, 0.7, 0.1, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .fade-up { animation: none !important; }
          .caret { animation: none !important; }
        }
      `}</style>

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
              /tools/late-fee-calculator
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link href="/" className="transition-colors hover:text-foreground">
              ← Back to home
            </Link>
            <Link href="/tools" className="transition-colors hover:text-foreground">
              All tools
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

      <JsonLd id="ld-late-fee-software" data={softwareApplicationSchema} />
      <JsonLd id="ld-late-fee-howto" data={howToSchema} />
      <JsonLd id="ld-late-fee-breadcrumb" data={breadcrumbSchema} />
      <JsonLd id="ld-late-fee-faq" data={faqSchema} />
      <JsonLd id="ld-late-fee-techarticle" data={techArticleSchema} />

      <LateFeeCalculatorTool />

      {/* ─── Legal frameworks glossary (server-rendered) ───────── */}
      <section
        id="legal-frameworks"
        aria-labelledby="legal-frameworks-heading"
        className="relative border-t border-border/60 bg-surface-low/20"
      >
        <div className="mx-auto max-w-3xl px-6 py-16">
          <Reveal className="mb-8">
            <p className="mb-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              // reference
            </p>
            <h2
              id="legal-frameworks-heading"
              className="text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Legal frameworks for late-payment interest
            </h2>
          </Reveal>

          <StaggerGroup as="div" staggerChildren={0.1}>
            <StaggerItem as="article" className="mb-10">
              <h3 className="mb-3 text-xl font-semibold tracking-tight">
                EU - Directive 2011/7
              </h3>
              <p className="mb-3 text-base leading-relaxed text-muted-foreground">
                Directive 2011/7/EU on combating late payment in commercial
                transactions applies to B2B transactions across the European
                Union. Creditors are entitled to statutory interest of at least
                8 percentage points above the European Central Bank reference
                rate, plus a minimum fixed recovery fee of €40 per overdue
                invoice, claimable without a prior reminder.
              </p>
              <p className="text-sm">
                <a
                  href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32011L0007"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  Read Directive 2011/7/EU on EUR-Lex →
                </a>
              </p>
            </StaggerItem>

            <StaggerItem as="article" className="mb-10">
              <h3 className="mb-3 text-xl font-semibold tracking-tight">
                UK - Late Payment of Commercial Debts (Interest) Act 1998
              </h3>
              <p className="mb-3 text-base leading-relaxed text-muted-foreground">
                LPCDA 1998 governs B2B late payments in the United Kingdom. The
                statutory interest rate is the Bank of England base rate plus
                8 percentage points. Creditors can also claim a tiered fixed
                recovery fee: £40 on invoices up to £999.99, £70 on invoices
                from £1,000 to £9,999.99, and £100 on invoices of £10,000 or
                more.
              </p>
              <p className="text-sm">
                <a
                  href="https://www.legislation.gov.uk/ukpga/1998/20/contents"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  Read LPCDA 1998 on legislation.gov.uk →
                </a>
              </p>
            </StaggerItem>

            <StaggerItem as="article" className="mb-10">
              <h3 className="mb-3 text-xl font-semibold tracking-tight">
                US - Contractual late fees
              </h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                The United States has no single federal statute equivalent to
                EU Directive 2011/7 or UK LPCDA 1998. US late fees are governed
                by the contract between the parties and capped by each state&apos;s
                usury law. Most US jurisdictions permit a reasonable rate
                (often 1.0%–1.5% per month). Always check your state&apos;s usury
                cap before setting a rate.
              </p>
            </StaggerItem>

            <StaggerItem as="article" className="mb-10">
              <h3 className="mb-3 text-xl font-semibold tracking-tight">
                Simple vs. daily-compounding interest
              </h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                Simple interest applies the annual rate linearly to the number
                of days overdue. Daily compounding adds the accrued interest to
                the principal each day, producing a slightly higher total on
                long overdues. The calculator supports both modes so you can
                match whichever method your contract specifies.
              </p>
            </StaggerItem>
          </StaggerGroup>

          <Reveal>
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">
                Last reviewed: {LAST_REVIEWED_HUMAN}
              </strong>{" "}
              by the PayShield team. This reference is for general information
              only and is not legal advice - consult a lawyer in your jurisdiction
              before charging late fees or pursuing legal action.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ─── FAQ (FAQPage schema) ─────────────────────────────── */}
      <section
        id="late-fee-faq"
        aria-labelledby="late-fee-faq-heading"
        className="relative border-t border-border/60"
      >
        <div className="mx-auto max-w-3xl px-6 py-16">
          <Reveal className="mb-10">
            <p className="mb-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              // frequently asked questions
            </p>
            <h2
              id="late-fee-faq-heading"
              className="text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Late-fee FAQ
            </h2>
          </Reveal>
          <StaggerGroup as="div" className="space-y-8" staggerChildren={0.06}>
            {LATE_FEE_FAQS.map(({ q, a }) => (
              <StaggerItem key={q} as="article">
                <h3 className="mb-2 text-lg font-semibold text-foreground">
                  {q}
                </h3>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {a}
                </p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      <section className="relative border-t border-border/60 bg-background/60">
        <div className="mx-auto max-w-3xl px-6 py-10 text-sm text-muted-foreground">
          <Reveal>
            <p>
              Know what you&apos;re owed - now chase it.{" "}
              <Link
                href="/tools/demand-letter"
                className="text-foreground underline underline-offset-4 hover:text-primary"
              >
                Generate a free demand letter for this invoice →
              </Link>
            </p>
          </Reveal>
        </div>
      </section>

      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · free tools · {new Date().getFullYear()}</span>
          <Link href="/tools" className="hover:text-foreground">
            ← all tools
          </Link>
        </div>
      </footer>
    </div>
  );
}
