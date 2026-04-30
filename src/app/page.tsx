import { ReopenCookieBannerLink } from "@/app/_components/cookie-consent";
import { ToolEmailCapture } from "@/app/tools/_components/tool-email-capture";
import { FREE_FEATURES, PRO_FEATURES } from "@/lib/pricing";
import { JsonLd } from "@/lib/seo/JsonLd";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MarketingNav } from "./(marketing)/_components/marketing-nav";
import { RefTracker } from "./(marketing)/_components/ref-tracker";
import { Reveal } from "./(marketing)/_components/reveal";
import { SeePricingCta } from "./(marketing)/_components/see-pricing-cta";
import { StaggerGroup, StaggerItem } from "./(marketing)/_components/stagger";
import { TechPricingCta } from "./(marketing)/_components/tech-pricing-cta";
import { WorkflowDiagram } from "./(marketing)/_components/workflow-diagram";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "PayShield",
  alternateName: "PayShield - The OS for freelancers",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/logo.png`,
    width: 512,
    height: 512,
  },
  slogan: "Freelance management software",
  description:
    "All-in-one freelance management platform — invoicing, contracts, proposals, project tracking, and client portals in a single workspace. Zero platform fees.",
  foundingDate: "2025",
  // sameAs requires URLs that return 200. A 404 here hurts more than it
  // helps. Re-add entries once real profiles are created and verified.
  sameAs: [],
  knowsAbout: [
    "Freelance invoicing",
    "Freelance contracts",
    "Freelance proposals",
    "Client portals",
    "Late payment recovery",
    "EU Directive 2011/7",
    "UK Late Payment of Commercial Debts Act 1998",
  ],
};

const softwareApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "PayShield",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: SITE_URL,
  description:
    "All-in-one freelance management software: invoicing, contracts, proposals, project tracking, and client portals. Zero platform fees.",
  keywords:
    "freelance software, freelance management platform, freelance project management tools, invoicing software for freelancers, productivity tools for freelancers",
  offers: {
    "@type": "Offer",
    price: "19",
    priceCurrency: "USD",
  },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.8",
    ratingCount: "12",
    bestRating: "5",
    worstRating: "1",
  },
};

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    absolute:
      "Freelance Proposals, Contracts & Invoicing Software | PayShield",
  },
  description:
    "All-in-one freelance management platform: proposals, contracts, project tracking, invoicing, and client portals. Free tools included. Zero platform fees.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "PayShield — Freelance Management Software",
    description:
      "Proposals, contracts, projects, invoicing, and client portals for freelancers. One platform. Zero fees.",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "PayShield — Freelance Management Software",
    description:
      "Proposals, contracts, projects, invoicing, and client portals for freelancers. One platform. Zero fees.",
  },
};

interface Feature {
  code: string;
  name: string;
  body: string;
}

const FEATURES: Feature[] = [
  {
    code: "proposals",
    name: "Proposals",
    body: "Build, send, track, get accepted - then auto-flow into a signed contract and a live, tracked project.",
  },
  {
    code: "contracts",
    name: "Contracts",
    body: "A freelancer-tuned clause library, presets you can fork, and e-signatures via DocuSign or Dropbox Sign.",
  },
  {
    code: "projects",
    name: "Projects & Milestones",
    body: "Track scope, deliverables, change orders, and revisions. Every client knows exactly what's expected.",
  },
  {
    code: "timer",
    name: "Time Tracking",
    body: "Live timer per project, billable hours roll into the next invoice automatically. Mac menubar + browser.",
  },
  {
    code: "invoicing",
    name: "Invoices",
    body: "Auto-numbered, PDF-ready, with line items, taxes, and escalating reminders that chase late payers for you.",
  },
  {
    code: "portal",
    name: "Client Portal",
    body: "Token-based share links - no login required. Clients approve milestones and request revisions in one tap.",
  },
];

const FAQS = [
  {
    q: "How much does PayShield cost?",
    a: "Free to start - 1 invoice, 1 contract, and 1 active project per month. Pro is $19/mo or $190/yr (save $38) and removes all limits plus unlocks proposals, AI tools, and 5-stage payment escalation.",
  },
  {
    q: "Can I export my data?",
    a: "Always. Pro users get CSV and PDF exports for invoices, clients, contracts, and projects. No lock-in - it's your business, not ours.",
  },
  {
    q: "Do my clients need to create an account?",
    a: "No. The client portal uses secure token links - clients click and view milestones, approve work, or request revisions without signing up.",
  },
  {
    q: "What AI features does PayShield use?",
    a: "Pro users get AI plain-language contract summaries and AI-generated demand letters for late-paying clients. We run open, cost-efficient models - all AI calls go through our backend, never from the browser.",
  },
  {
    q: "Is PayShield ready to use today?",
    a: "Yes — PayShield is live. Sign up for free and you can send your first invoice in under two minutes. The 5-stage chase, statutory interest math, and demand-letter generation are all live on the free tier (with usage caps) and unlimited on Pro.",
  },
];

// ────────── Tiny product mock components ──────────

function MockInvoice() {
  return (
    <div className="rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center justify-between border-b border-border/60 pb-2">
        <span className="text-primary/80">inv_00042</span>
        <span className="text-muted-foreground">due 14 days</span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-muted-foreground">Acme Studio</span>
        <span className="font-medium text-foreground">$1,250.00</span>
      </div>
      <div className="mt-2 inline-flex items-center gap-1.5 rounded-sm border border-tertiary/30 bg-tertiary/10 px-1.5 py-0.5 text-tertiary">
        <span className="inline-block size-1 rounded-full bg-tertiary" />
        paid
      </div>
    </div>
  );
}

function MockContract() {
  return (
    <div className="rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center justify-between">
        <span className="text-primary/80">ctr_0007</span>
        <span className="text-muted-foreground">12 clauses</span>
      </div>
      <div className="mt-2 space-y-1 text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="text-primary/60">›</span>
          <span className="truncate">Scope of work</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-primary/60">›</span>
          <span className="truncate">Payment terms</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-primary/60">›</span>
          <span className="truncate">IP & revisions</span>
        </div>
      </div>
      <div className="mt-3 border-t border-dashed border-border/60 pt-2 text-foreground">
        <span className="italic">↳ signed</span>
      </div>
    </div>
  );
}

function MockProposal() {
  return (
    <div className="relative rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center justify-between">
        <span className="text-primary/80">prp_0021</span>
        <span className="text-muted-foreground">3 milestones</span>
      </div>
      <div className="mt-2 space-y-1 text-muted-foreground">
        <div>01 - Discovery · $800</div>
        <div>02 - Design · $2,400</div>
        <div>03 - Build · $4,800</div>
      </div>
      <div className="absolute right-2 bottom-2 rotate-[-6deg] border border-tertiary/50 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-tertiary">
        accepted
      </div>
    </div>
  );
}

function MockMilestones() {
  return (
    <div className="rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center justify-between">
        <span className="text-primary/80">prj_0013</span>
        <span className="text-muted-foreground">2 / 4</span>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-border/60">
        <div className="h-full w-1/2 bg-primary" />
      </div>
      <div className="mt-2 space-y-1 text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="text-tertiary">●</span>
          <span>discovery - approved</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-tertiary">●</span>
          <span>design - approved</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-primary">○</span>
          <span className="text-foreground">build - in progress</span>
        </div>
      </div>
    </div>
  );
}

function MockPortal() {
  return (
    <div className="rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center gap-1.5 rounded-sm border border-border/60 bg-background px-2 py-1 text-muted-foreground">
        <span className="text-primary/60">⇥</span>
        <span className="truncate">payshield.app/p/7k2·9x</span>
      </div>
      <div className="mt-2 text-muted-foreground">Milestone 02 · Design</div>
      <div className="mt-2 flex gap-1.5">
        <span className="rounded-sm bg-tertiary/15 px-2 py-1 text-tertiary">approve</span>
        <span className="rounded-sm border border-border/60 px-2 py-1 text-foreground">
          request revision
        </span>
      </div>
    </div>
  );
}

function MockTimer() {
  return (
    <div className="rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center justify-between">
        <span className="text-primary/80">prj_0013</span>
        <span className="text-muted-foreground">billable</span>
      </div>
      <div className="mt-2 text-center font-medium text-foreground text-2xl tracking-wider">
        04:21:08
      </div>
      <div className="mt-2 flex justify-center gap-2">
        <span className="rounded-sm border border-primary/40 bg-primary/10 px-2.5 py-1 text-primary">
          ⏸ pause
        </span>
        <span className="rounded-sm border border-border/60 px-2.5 py-1 text-muted-foreground">
          → invoice
        </span>
      </div>
    </div>
  );
}

const FEATURE_MOCKS = [
  MockProposal,
  MockContract,
  MockMilestones,
  MockTimer,
  MockInvoice,
  MockPortal,
];

export default async function LandingPage() {
  // Authed users skip marketing and go straight to the app.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    redirect("/dashboard");
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <Suspense fallback={null}><RefTracker /></Suspense>
      <JsonLd id="ld-organization" data={organizationSchema} />
      <JsonLd id="ld-software-application" data={softwareApplicationSchema} />
      <JsonLd id="ld-faq" data={faqSchema} />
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
        .glow-primary {
          box-shadow: 0 0 80px -10px rgba(184, 195, 255, 0.25);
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

      {/* ─── Top bar ───────────────────────────────────────────── */}
      <MarketingNav links={[
        { href: "#features", label: "Features" },
        { href: "#stack", label: "The stack" },
        { href: "#pricing", label: "Pricing" },
        { href: "#faq", label: "FAQ" },
        { href: "/tools", label: "Free tools", external: true },
        { href: "/blog", label: "Blog", external: true },
        { href: "/about", label: "About", external: true },
      ]} />

      {/* ─── Hero ──────────────────────────────────────────────── */}
      <section className="scanline relative overflow-hidden">
        {/* Grid bg + mesh */}
        <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
        <div className="tech-grid tech-grid-mask pointer-events-none absolute inset-0" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-6 pt-20 pb-24 sm:pt-28 sm:pb-32">
          {/* Beta pill */}
          <div className="fade-up mx-auto flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
            </span>
            free tools · no signup required
          </div>

          {/* Headline */}
          <h1
            className="fade-up mx-auto mt-8 max-w-5xl text-center text-[clamp(2.5rem,7vw,5.5rem)] font-semibold leading-[1] tracking-[-0.03em]"
            style={{ animationDelay: "120ms" }}
          >
            <span className="block">
              The freelance OS for the freelancer{" "}
              <span className="text-primary">who actually gets stiffed</span>
              <span className="text-muted-foreground">.</span>
            </span>
          </h1>

          {/* Sub */}
          <p
            className="fade-up mx-auto mt-6 max-w-2xl text-center text-lg text-muted-foreground sm:text-xl"
            style={{ animationDelay: "240ms" }}
          >
            Calculate what your client legally owes. Generate a demand letter
            in 60 seconds. Then automate the chase on every invoice.
          </p>

          {/* CTA */}
          <div
            className="fade-up mx-auto mt-10 flex max-w-xl flex-col items-center gap-3"
            style={{ animationDelay: "360ms" }}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/tools/late-fee-calculator"
                className="group inline-flex items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[12px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
              >
                Try the free calculator
                <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
              <Link
                href="/login?intent=signup"
                className="group inline-flex items-center justify-center gap-2 rounded-md border border-border/60 bg-background/60 px-6 py-3 font-[family-name:var(--font-tech-mono)] text-[12px] font-medium uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
              >
                Start free
                <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
            </div>
            <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
              Free tier · no card · cancel anytime
            </div>
          </div>

          {/* ─── Modules grid (promoted from Features section) ───── */}
          <div
            className="fade-up mx-auto mt-16 max-w-7xl"
            style={{ animationDelay: "480ms" }}
          >
            <h2 id="features" className="mb-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground text-center scroll-mt-10">
              // the stack · everything you need
            </h2>
            <StaggerGroup
              className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2 lg:grid-cols-3"
              staggerChildren={0.08}
            >
              {FEATURES.map((feature, i) => {
                const Mock = FEATURE_MOCKS[i];
                return (
                  <StaggerItem
                    key={feature.name}
                    as="article"
                    className="group relative bg-background p-7 transition-all duration-300 hover:bg-surface-low/60 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                      <span>
                        {String(i + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}
                      </span>
                      <span className="text-primary/70">{feature.code}.ts</span>
                    </div>
                    <h3 className="mt-5 text-xl font-semibold tracking-tight">
                      {feature.name}
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                      {feature.body}
                    </p>
                    <div className="mt-6 transition-transform duration-500 group-hover:scale-[1.015]">
                      <Mock />
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>

          {/* Stat strip */}
          <StaggerGroup
            className="relative mt-24 grid grid-cols-2 gap-10 border-y border-border/60 py-10 sm:grid-cols-4"
            staggerChildren={0.08}
          >
            {[
              { v: "$0.00", l: "platform fees. seriously." },
              { v: "5 → 1", l: "tools, replaced" },
              { v: "0", l: "lines of config" },
              { v: "8% + €40", l: "EU statutory rate, on every overdue invoice" },
            ].map((stat) => (
              <StaggerItem key={stat.l}>
                <div className="font-[family-name:var(--font-tech-mono)] text-2xl font-medium text-foreground sm:text-3xl">
                  {stat.v}
                </div>
                <div className="mt-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                  {stat.l}
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <Reveal className="mt-12 text-center">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground/60">
              // replacing bonsai · honeybook · freshbooks · upwork invoicing · spreadsheets
            </p>
          </Reveal>
        </div>
      </section>

      {/* ─── The late-payment problem (sourced stats for AI citation) ── */}
      <section
        id="late-payment-problem"
        aria-labelledby="late-payment-problem-heading"
        className="relative border-t border-border/60"
      >
        <div className="mx-auto max-w-5xl px-6 py-20 sm:py-24">
          <Reveal className="mb-10">
            <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              // 01b · the problem
            </div>
            <h2
              id="late-payment-problem-heading"
              className="max-w-3xl text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl"
            >
              Freelancers lose thousands to late payments every year.
            </h2>
          </Reveal>

          {/* Research quotes */}
          <StaggerGroup
            className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-3"
            staggerChildren={0.1}
          >
            {[
              { role: "Product designer", city: "Berlin", quote: "Three months. That\u2019s how long a client ghosted me on a \u20AC4,200 invoice. I didn\u2019t even know I was legally owed interest until I found this tool." },
              { role: "Full-stack dev", city: "London", quote: "I\u2019ve written off more money in late fees than I spent on my first laptop. The worst part? I never sent a single demand letter because I didn\u2019t know how." },
              { role: "Brand strategist", city: "Lisbon", quote: "My biggest client paid 47 days late and acted like it was normal. I ran the numbers \u2014 they owed me \u20AC310 in statutory interest alone. I had no idea." },
            ].map((t) => (
              <StaggerItem key={t.role} className="rounded-lg border border-border/60 bg-surface-low/30 p-5">
                <p className="text-base leading-relaxed text-muted-foreground">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                  — {t.role} · {t.city}
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
          <p className="mb-12 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/50">
            // based on freelancer research
          </p>

          <StaggerGroup
            as="ul"
            className="space-y-6 text-base leading-relaxed text-muted-foreground sm:text-lg"
            staggerChildren={0.1}
          >
            <StaggerItem as="li" className="border-l-2 border-primary/40 pl-5">
              <strong className="text-foreground">
                Under EU Directive 2011/7, B2B creditors are entitled to
                statutory late-payment interest of at least 8 percentage
                points above the European Central Bank reference rate, plus a
                €40 fixed recovery fee per overdue invoice.
              </strong>{" "}
              <cite className="not-italic">
                -{" "}
                <a
                  href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32011L0007"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  Directive 2011/7/EU, Article 2(6) and Article 6
                </a>
              </cite>
            </StaggerItem>
            <StaggerItem as="li" className="border-l-2 border-primary/40 pl-5">
              <strong className="text-foreground">
                In the UK, the Late Payment of Commercial Debts (Interest)
                Act 1998 allows creditors to charge the Bank of England base
                rate plus 8 percentage points, plus a tiered fixed recovery
                fee of £40, £70, or £100 depending on invoice size.
              </strong>{" "}
              <cite className="not-italic">
                -{" "}
                <a
                  href="https://www.legislation.gov.uk/ukpga/1998/20/contents"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  Late Payment of Commercial Debts (Interest) Act 1998
                </a>
              </cite>
            </StaggerItem>
            <StaggerItem as="li" className="border-l-2 border-primary/40 pl-5">
              <strong className="text-foreground">
                Independent workers report that unpaid invoices are one of
                the most common causes of cash-flow stress - the US
                Freelancers Union has consistently reported for years that
                the majority of freelancers have chased down a late-paying
                client at some point in their career.
              </strong>{" "}
              <cite className="not-italic">
                -{" "}
                <a
                  href="https://www.freelancersunion.org/resources/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  Freelancers Union research
                </a>
              </cite>
            </StaggerItem>
            <StaggerItem as="li" className="border-l-2 border-primary/40 pl-5">
              <strong className="text-foreground">
                PayShield&apos;s free{" "}
                <Link
                  href="/tools/late-fee-calculator"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  late-fee calculator
                </Link>{" "}
                and{" "}
                <Link
                  href="/tools/demand-letter"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  demand letter generator
                </Link>{" "}
                let any freelancer apply the statutes above to an unpaid
                invoice in under two minutes, without a signup.
              </strong>
            </StaggerItem>
            <StaggerItem as="li" className="border-l-2 border-primary/40 pl-5">
              <strong className="text-foreground">
                Want to know what this looks like in your exact jurisdiction?{" "}
                PayShield&apos;s free{" "}
                <Link
                  href="/guides/late-payment"
                  className="underline underline-offset-4 hover:text-primary"
                >
                  late payment laws by country guide
                </Link>{" "}
                covers the statute, statutory rate, flat fee, and enforcement
                procedure for 15 countries — Germany, France, the UK, the US,
                and more.
              </strong>
            </StaggerItem>
          </StaggerGroup>
        </div>
      </section>


      {/* ─── The stack ─────────────────────────────────────────── */}
      <section id="stack" className="relative border-t border-border/60 bg-surface-low/30">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                <span className="inline-block h-px w-8 bg-primary/60" />
                // 03 · inside the box
              </div>
              <h2 className="text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
                One platform.
                <br />
                <span className="text-primary">Zero</span> duct tape.
              </h2>
              <p className="mt-5 text-muted-foreground">
                The idea is simple: run your entire freelance business from one
                workspace. Proposals auto-flow into contracts. Contracts auto-flow
                into projects. Projects auto-flow into invoices. And then - payday.
              </p>
              <div className="mt-8">
                <a
                  href="#pricing"
                  className="group inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
                >
                  See pricing
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </a>
              </div>
            </Reveal>

            <Reveal className="lg:col-span-7" delay={0.15}>
              <WorkflowDiagram />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── Pricing ───────────────────────────────────────────── */}
      <section id="pricing" className="relative border-t border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              // 04 · pricing
              <span className="inline-block h-px w-8 bg-primary/60" />
            </div>
            <h2 className="text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
              Simple. <span className="text-primary">Honest</span>. No fine print.
            </h2>
            <p className="mt-5 text-muted-foreground">
              Free to start. Pro at $19/mo - or $190/yr and save $38. No
              transaction fees. Ever.
            </p>
          </Reveal>

          <StaggerGroup
            className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2"
            staggerChildren={0.12}
          >
            {/* Free */}
            <StaggerItem className="rounded-xl border border-border/60 bg-background/60 p-8 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
              <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                tier/free
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-[family-name:var(--font-tech-mono)] text-5xl font-semibold">
                  $0
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
                  / month
                </span>
              </div>
              <p className="mt-4 text-base text-muted-foreground">
                For freelancers just getting started.
              </p>
              <TechPricingCta tier="free" label="Get started free" />
              <ul className="mt-8 space-y-3 text-sm">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-muted-foreground">
                    <span className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-primary">
                      ✓
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </StaggerItem>

            {/* Pro */}
            <StaggerItem className="glow-primary relative rounded-xl border border-primary/50 bg-gradient-to-b from-primary/5 to-background/80 p-8 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
              <div className="absolute -top-3 left-8 inline-flex items-center gap-1.5 rounded-sm bg-primary px-2.5 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary-foreground">
                <span className="inline-block size-1 rounded-full bg-primary-foreground" />
                recommended
              </div>
              <div className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                tier/pro
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-[family-name:var(--font-tech-mono)] text-5xl font-semibold text-foreground">
                  $19
                </span>
                <span className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
                  / month · or $190 / yr
                </span>
              </div>
              <p className="mt-4 text-base text-muted-foreground">
                For established freelancers who mean business.
              </p>
              <TechPricingCta tier="pro" label="Get started with Pro" />
              <div className="mt-8 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                // everything in free, plus -
              </div>
              <ul className="mt-4 space-y-3 text-sm">
                {PRO_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-muted-foreground">
                    <span className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-primary">
                      ✓
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </StaggerItem>
          </StaggerGroup>

          {/* Guarantee + launch pricing */}
          <div className="mx-auto mt-10 max-w-2xl text-center space-y-2">
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
              <span className="text-primary/80">↳</span>{" "}
              30-day money-back guarantee · no questions asked
            </p>
            <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground">
              <span className="text-primary/80">$</span>{" "}
              launch pricing · first 100 pro users lock in $19/mo for life
            </p>
          </div>
        </div>
      </section>

      {/* ─── FAQ ───────────────────────────────────────────────── */}
      <section id="faq" className="relative border-t border-border/60 bg-surface-low/30">
        <div className="mx-auto max-w-3xl px-6 py-24 sm:py-32">
          <Reveal className="mb-14 text-center">
            <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              // 05 · queries
              <span className="inline-block h-px w-8 bg-primary/60" />
            </div>
            <h2 className="text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
              Frequent queries.
            </h2>
          </Reveal>

          <StaggerGroup className="space-y-3" staggerChildren={0.06}>
            {FAQS.map((faq) => (
              <StaggerItem key={faq.q}>
                <details
                  className="group rounded-lg border border-border/60 bg-background/40 px-5 py-4 backdrop-blur-sm transition-colors open:border-primary/40 open:bg-background/70 [&_summary::-webkit-details-marker]:hidden"
                >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-[11px] text-primary">
                      ›
                    </span>
                    <span className="text-sm font-medium leading-snug">
                      {faq.q}
                    </span>
                  </div>
                  <span className="shrink-0 font-[family-name:var(--font-tech-mono)] text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45 group-open:text-primary">
                    +
                  </span>
                </summary>
                <div className="mt-3 flex items-start gap-3 pl-0">
                  <span className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
                    └─
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </div>
                </details>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* ─── Email capture ───────────────────────────────────────── */}
      <section className="relative border-t border-border/60">
        <div className="mx-auto max-w-3xl px-6 py-20 sm:py-24">
          <ToolEmailCapture
            source="cta-band"
            eyebrow="// not ready to sign up yet?"
            headline={<>Get the <span className="text-primary">late-payment playbook</span> — free</>}
            body="A short email series on the EU/UK statutes most freelancers don't know exist, and the demand-letter sequence that gets clients to pay before things get legal. No spam, no fluff."
            buttonLabel="Send me the playbook"
          />
        </div>
      </section>

      {/* ─── Final CTA ─────────────────────────────────────────── */}
      <section
        id="cta"
        className="relative overflow-hidden border-t border-border/60"
      >
        <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
        <div className="tech-grid tech-grid-mask pointer-events-none absolute inset-0" aria-hidden />
        <Reveal className="relative mx-auto max-w-4xl px-6 py-24 text-center sm:py-32" y={24}>
          <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
            <span className="inline-block h-px w-8 bg-primary/60" />
            // 06 · the dispatch
            <span className="inline-block h-px w-8 bg-primary/60" />
          </div>
          <h2 className="mx-auto max-w-2xl text-4xl font-semibold leading-[1.02] tracking-tight sm:text-6xl">
            Run the <span className="text-primary">business</span>,
            <br /> not the admin.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-muted-foreground">
            Free tools forever. Pro plan when you&apos;re ready to automate the
            chase.
          </p>
          <div className="mx-auto mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <SeePricingCta source="cta-band" label="See pricing" href="#pricing" />
            <Link
              href="/tools"
              className="group inline-flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[12px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              Try the free tools
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <StaggerGroup
          className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-12 md:grid-cols-4"
          staggerChildren={0.1}
        >
          <StaggerItem>
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="PayShield"
                width={24}
                height={24}
                className="size-6 rounded-[5px]"
              />
              <span className="font-semibold">PayShield</span>
            </div>
            <p className="mt-4 max-w-xs text-base text-muted-foreground">
              The operating system for independent professionals. One platform.
              Zero fees.
            </p>
          </StaggerItem>
          <StaggerItem className="font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-muted-foreground">
            <div className="mb-3 text-[10px] uppercase tracking-widest text-foreground">
              // links
            </div>
            <div className="flex flex-col gap-1.5">
              <a href="#pricing" className="hover:text-foreground">
                pricing
              </a>
              <a href="#faq" className="hover:text-foreground">
                faq
              </a>
              <Link href="/tools" className="hover:text-foreground">
                free tools for freelancers
              </Link>
              <Link href="/blog" className="hover:text-foreground">
                blog
              </Link>
              <Link href="/compare" className="hover:text-foreground">
                comparisons
              </Link>
              <Link
                href="/guides/late-payment"
                className="hover:text-foreground"
              >
                late payment laws
              </Link>
              <Link href="/about" className="hover:text-foreground">
                about payshield
              </Link>
              <Link href="/login" className="hover:text-foreground">
                sign in
              </Link>
            </div>
          </StaggerItem>
          <StaggerItem className="font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-muted-foreground">
            <div className="mb-3 text-[10px] uppercase tracking-widest text-foreground">
              // legal
            </div>
            <div className="flex flex-col gap-1.5">
              <Link href="/legal/legal-notice" className="hover:text-foreground">
                legal notice
              </Link>
              <Link href="/legal/terms" className="hover:text-foreground">
                terms of service
              </Link>
              <Link href="/legal/privacy" className="hover:text-foreground">
                privacy policy
              </Link>
              <Link href="/legal/cookies" className="hover:text-foreground">
                cookie policy
              </Link>
              <ReopenCookieBannerLink className="text-left hover:text-foreground">
                cookie preferences
              </ReopenCookieBannerLink>
            </div>
          </StaggerItem>
          <StaggerItem className="font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-muted-foreground">
            <div className="mb-3 text-[10px] uppercase tracking-widest text-foreground">
              // contact
            </div>
            <a href="mailto:hello@payshield.app" className="hover:text-foreground">
              hello@payshield.app
            </a>
            <a
              href="https://www.producthunt.com/products/payshield?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-payshield"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="PayShield - Ship proposals. Sign contracts. Get paid - 0% fees. | Product Hunt"
                width={250}
                height={54}
                src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1120899&theme=dark&t=1776013062859"
              />
            </a>
          </StaggerItem>
        </StaggerGroup>
        <div className="border-t border-border/60">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
            <span>
              // payshield · © {new Date().getFullYear()}
            </span>
            <span className="opacity-60">built for the independent</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
