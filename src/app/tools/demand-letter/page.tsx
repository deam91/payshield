import { Reveal } from "@/app/(marketing)/_components/reveal";
import { StaggerGroup, StaggerItem } from "@/app/(marketing)/_components/stagger";
import { JsonLd } from "@/lib/seo/JsonLd";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { DemandLetterTool } from "./_components/demand-letter-tool";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: "Free Demand Letter Generator for Freelancers - PayShield",
  description:
    "Generate a professional demand letter for an unpaid freelance invoice in 60 seconds. Free, no signup, downloadable PDF. Built for freelancers chasing late payments.",
  alternates: { canonical: "/tools/demand-letter" },
  openGraph: {
    title: "Free Demand Letter Generator for Freelancers",
    description:
      "Get a professional demand letter for an unpaid invoice in 60 seconds. Free, no signup, downloadable PDF.",
    type: "website",
    url: "/tools/demand-letter",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Demand Letter Generator for Freelancers",
    description:
      "Get a professional demand letter for an unpaid invoice in 60 seconds. Free, no signup.",
  },
};

const softwareApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "PayShield Demand Letter Generator",
  url: `${SITE_URL}/tools/demand-letter`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Free demand letter generator for freelancers chasing unpaid invoices. Produces a professional, downloadable PDF in 60 seconds.",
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

// ISO date when the explainer / FAQ content on this page was last
// human-reviewed. Update on any material change to the statute summaries,
// the legal framing, or the guidance below the tool.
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
      name: "Demand Letter Generator",
      item: `${SITE_URL}/tools/demand-letter`,
    },
  ],
};

const DEMAND_LETTER_FAQS: { q: string; a: string }[] = [
  {
    q: "What is a demand letter for an unpaid invoice?",
    a: "A demand letter is a formal written notice from a creditor to a debtor requesting payment of an overdue debt within a specific timeframe. For freelancers, it is typically the first formal step after informal reminders have failed and is often a prerequisite before filing a small-claims case.",
  },
  {
    q: "Do demand letters actually work for freelancers?",
    a: "In most cases, yes. Credit-management research consistently puts formal demand-letter recovery rates well above informal reminders alone. A demand letter signals you are serious, creates a documented paper trail, and shifts the conversation from 'friendly chasing' to 'pre-legal notice' - which is often enough to trigger payment.",
  },
  {
    q: "Is a demand letter legally binding?",
    a: "A demand letter itself is not a court order, but it establishes a documented record that the debtor was formally notified of the debt and given a chance to pay. In most jurisdictions, courts expect creditors to attempt informal resolution before filing suit, and a demand letter is the most common form of that attempt.",
  },
  {
    q: "How much should I charge in late fees on the demand letter?",
    a: "Charge what the law or your contract allows. In the EU, Directive 2011/7 entitles you to at least 8 percentage points above the ECB reference rate plus a €40 fixed fee. In the UK, LPCDA 1998 allows the Bank of England base rate plus 8 percentage points plus a tiered fixed fee. In the US, the contract governs - check your state's usury cap.",
  },
  {
    q: "How long should I give the client to pay?",
    a: "A firm deadline of 7 to 14 calendar days is standard for freelance demand letters. Shorter deadlines can look unreasonable in court; longer deadlines undermine the urgency. Pick a specific calendar date, not a vague timeframe, and state the consequences of missing it.",
  },
  {
    q: "Is a demand letter legally required before suing?",
    a: "In many US states and most of Europe, a formal demand is required - or at least strongly expected - before filing a small-claims or commercial case. Even where it is not strictly required, sending one first is usually cheaper, faster, and creates evidence a court will want to see later.",
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: DEMAND_LETTER_FAQS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

const techArticleSchema = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "Free Demand Letter Generator for Freelancers",
  description:
    "Free tool and reference guide for writing a professional demand letter for an unpaid freelance invoice. Includes a generator, a definition, when to send one, and what a strong demand letter includes.",
  url: `${SITE_URL}/tools/demand-letter`,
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
    { "@type": "Thing", name: "Freelance invoicing" },
    { "@type": "Thing", name: "Late payment recovery" },
    { "@type": "Thing", name: "Demand letter" },
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to write a demand letter for an unpaid freelance invoice",
  description:
    "Draft a professional demand letter for a late or unpaid invoice in under two minutes.",
  totalTime: "PT2M",
  tool: [{ "@type": "HowToTool", name: "PayShield Demand Letter Generator" }],
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Enter your details",
      text: "Add your name, business name, and contact information so the letter identifies you as the sender.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Enter the client's details",
      text: "Add the client's legal name and address so the letter is correctly addressed.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Enter the invoice details",
      text: "Add the invoice number, amount owed, original due date, and how many days overdue the payment is.",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Set a new payment deadline",
      text: "Choose a firm deadline - typically 7 to 14 days - by which the client must pay before further action.",
    },
    {
      "@type": "HowToStep",
      position: 5,
      name: "Download the PDF",
      text: "Review the generated letter and download it as a PDF to email or send by registered mail.",
    },
  ],
};

export default function DemandLetterPage() {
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
              /tools/demand-letter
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

      <JsonLd id="ld-demand-letter-software" data={softwareApplicationSchema} />
      <JsonLd id="ld-demand-letter-howto" data={howToSchema} />
      <JsonLd id="ld-demand-letter-breadcrumb" data={breadcrumbSchema} />
      <JsonLd id="ld-demand-letter-faq" data={faqSchema} />
      <JsonLd id="ld-demand-letter-techarticle" data={techArticleSchema} />

      <DemandLetterTool />

      {/* ─── What is a demand letter? (server-rendered explainer) ─ */}
      <section
        id="what-is-a-demand-letter"
        aria-labelledby="what-is-a-demand-letter-heading"
        className="relative border-t border-border/60 bg-surface-low/20"
      >
        <div className="mx-auto max-w-3xl px-6 py-16">
          <Reveal className="mb-8">
            <p className="mb-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              // reference
            </p>
            <h2
              id="what-is-a-demand-letter-heading"
              className="mb-5 text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              What is a demand letter?
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              A demand letter is a formal written notice from a creditor to a
              debtor requesting payment of an overdue debt within a specific
              timeframe. For freelancers, it is typically the first formal step
              after informal reminders have failed and is often a prerequisite
              before filing a small-claims case.
            </p>
          </Reveal>

          <Reveal>
            <h3 className="mb-3 text-xl font-semibold tracking-tight">
              When to send one
            </h3>
          </Reveal>
          <StaggerGroup
            as="ul"
            className="mb-8 space-y-2 text-base leading-relaxed text-muted-foreground"
            staggerChildren={0.06}
          >
            <StaggerItem as="li" className="flex gap-3">
              <span className="mt-[0.6em] inline-block h-1 w-1 flex-none rounded-full bg-primary" />
              Invoice is 30+ days overdue with no response to polite reminders
            </StaggerItem>
            <StaggerItem as="li" className="flex gap-3">
              <span className="mt-[0.6em] inline-block h-1 w-1 flex-none rounded-full bg-primary" />
              Client has gone silent or is actively avoiding payment
            </StaggerItem>
            <StaggerItem as="li" className="flex gap-3">
              <span className="mt-[0.6em] inline-block h-1 w-1 flex-none rounded-full bg-primary" />
              You&apos;re preparing to escalate to small-claims court or a
              collections agency
            </StaggerItem>
            <StaggerItem as="li" className="flex gap-3">
              <span className="mt-[0.6em] inline-block h-1 w-1 flex-none rounded-full bg-primary" />
              You want a documented paper trail before further legal action
            </StaggerItem>
          </StaggerGroup>

          <Reveal>
            <h3 className="mb-3 text-xl font-semibold tracking-tight">
              What a strong freelance demand letter includes
            </h3>
          </Reveal>
          <StaggerGroup
            as="ol"
            className="mb-8 list-decimal space-y-2 pl-5 text-base leading-relaxed text-muted-foreground"
            staggerChildren={0.06}
          >
            <StaggerItem as="li">Your full name, business name, and contact information</StaggerItem>
            <StaggerItem as="li">The client&apos;s legal name and billing address</StaggerItem>
            <StaggerItem as="li">
              The invoice number, amount owed, and the original due date
            </StaggerItem>
            <StaggerItem as="li">
              A clear statement that payment is overdue and a formal demand
              for payment
            </StaggerItem>
            <StaggerItem as="li">A firm new deadline (typically 7–14 calendar days)</StaggerItem>
            <StaggerItem as="li">
              A statement of consequences if payment is not received - late
              fees, collections, or legal action
            </StaggerItem>
          </StaggerGroup>

          <Reveal>
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">
                Last reviewed: {LAST_REVIEWED_HUMAN}
              </strong>{" "}
              by the PayShield team. This reference is for general information
              only and is not legal advice - consult a lawyer in your jurisdiction
              before taking legal action.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ─── FAQ (FAQPage schema) ─────────────────────────────── */}
      <section
        id="demand-letter-faq"
        aria-labelledby="demand-letter-faq-heading"
        className="relative border-t border-border/60"
      >
        <div className="mx-auto max-w-3xl px-6 py-16">
          <Reveal className="mb-10">
            <p className="mb-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              // frequently asked questions
            </p>
            <h2
              id="demand-letter-faq-heading"
              className="text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Demand letter FAQ
            </h2>
          </Reveal>
          <StaggerGroup as="div" className="space-y-8" staggerChildren={0.06}>
            {DEMAND_LETTER_FAQS.map(({ q, a }) => (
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
              Already know the client owes you - but not how much the late fees add up to?{" "}
              <Link
                href="/tools/late-fee-calculator"
                className="text-foreground underline underline-offset-4 hover:text-primary"
              >
                Calculate the exact statutory late fee your client owes →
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
