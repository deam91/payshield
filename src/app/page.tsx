import { FREE_FEATURES, PRO_FEATURES } from "@/lib/pricing";
import { JsonLd } from "@/lib/seo/JsonLd";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Reveal } from "./(marketing)/_components/reveal";
import { StaggerGroup, StaggerItem } from "./(marketing)/_components/stagger";
import { TechPricingCta } from "./(marketing)/_components/tech-pricing-cta";
import { TechWaitlist } from "./(marketing)/_components/tech-waitlist";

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
  slogan: "The OS for freelancers",
  description:
    "All-in-one platform for independent freelancers - invoicing, contracts, proposals, projects, and client portals in a single workspace. Zero platform fees.",
  foundingDate: "2025",
  // Every URL in sameAs must exist and return 200. Remove any entry whose
  // target is not yet live - a 404 here hurts more than the field helps.
  // TODO: verify each URL resolves before production launch.
  sameAs: [
    "https://x.com/payshield",
    "https://www.linkedin.com/company/payshield",
  ],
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
    "Invoicing, contracts, proposals, projects, and client portals for freelancers. Zero platform fees.",
  offers: {
    "@type": "Offer",
    price: "19",
    priceCurrency: "USD",
  },
};

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PayShield - Ship proposals. Sign contracts. Get paid.",
  description:
    "The operating system for independent professionals. Invoicing, contracts, proposals, projects, and client portals - all in one place, for $19/mo. Zero platform fees.",
  openGraph: {
    title: "PayShield - The OS for freelancers",
    description:
      "Invoicing, contracts, proposals, projects, and client portals. One platform. Zero fees.",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "PayShield - The OS for freelancers",
    description:
      "Invoicing, contracts, proposals, projects, and client portals. One platform. Zero fees.",
  },
};

interface Feature {
  code: string;
  name: string;
  body: string;
}

const FEATURES: Feature[] = [
  {
    code: "invoicing",
    name: "Invoices",
    body: "Auto-numbered, PDF-ready, with line items, taxes, and escalating reminders that chase late payers for you.",
  },
  {
    code: "contracts",
    name: "Contracts",
    body: "A freelancer-tuned clause library, presets you can fork, and e-signatures via DocuSign or Dropbox Sign.",
  },
  {
    code: "proposals",
    name: "Proposals",
    body: "Build, send, track, get accepted - then auto-flow into a signed contract and a live, tracked project.",
  },
  {
    code: "projects",
    name: "Projects & Milestones",
    body: "Track scope, deliverables, change orders, and revisions. Every client knows exactly what's expected.",
  },
  {
    code: "portal",
    name: "Client Portal",
    body: "Token-based share links - no login required. Clients approve milestones and request revisions in one tap.",
  },
  {
    code: "profile",
    name: "Public Profile",
    body: "Your portfolio page with specialty stack, case studies, and a shareable slug. Your brand, not ours.",
  },
];

const FAQS = [
  {
    q: "How much does PayShield cost?",
    a: "Free to start - 3 invoices, 1 contract, and 3 active projects per month. Pro is $19/mo or $190/yr (save $38) and removes all limits plus unlocks proposals, AI tools, and 5-stage payment escalation.",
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
    q: "When does the closed beta start?",
    a: "Rolling invites are going out now. Join the waitlist to get early access - we're letting people in in small batches to keep the experience high-quality.",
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

function MockProfile() {
  return (
    <div className="rounded-md border border-border/60 bg-background/60 p-3 font-[family-name:var(--font-tech-mono)] text-[10px]">
      <div className="flex items-center gap-2">
        <div className="size-7 rounded-full bg-primary/20 ring-1 ring-primary/40" />
        <div>
          <div className="font-medium text-foreground">Your Name</div>
          <div className="text-muted-foreground">payshield.app/@you</div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1 text-[9px]">
        <span className="rounded-sm border border-border/60 px-1.5 py-0.5 text-muted-foreground">
          product design
        </span>
        <span className="rounded-sm border border-border/60 px-1.5 py-0.5 text-muted-foreground">
          saas
        </span>
        <span className="rounded-sm border border-border/60 px-1.5 py-0.5 text-muted-foreground">
          b2b
        </span>
      </div>
    </div>
  );
}

const FEATURE_MOCKS = [
  MockInvoice,
  MockContract,
  MockProposal,
  MockMilestones,
  MockPortal,
  MockProfile,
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
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="size-6 rounded-[5px]"
              priority
              aria-hidden
            />
            <span className="font-semibold tracking-tight">PayShield</span>
            <span className="hidden rounded-sm border border-border/60 bg-background/80 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground sm:inline">
              v0.1.0-beta
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#stack" className="transition-colors hover:text-foreground">
              The stack
            </a>
            <a href="#pricing" className="transition-colors hover:text-foreground">
              Pricing
            </a>
            <a href="#faq" className="transition-colors hover:text-foreground">
              FAQ
            </a>
            <Link href="/tools" className="transition-colors hover:text-foreground">
              Free tools
            </Link>
            <Link href="/blog" className="transition-colors hover:text-foreground">
              Blog
            </Link>
            <Link href="/about" className="transition-colors hover:text-foreground">
              About
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <a
              href="#waitlist"
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_24px_-6px] hover:shadow-primary"
            >
              Join beta <span aria-hidden>→</span>
            </a>
          </div>
        </div>
      </header>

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
            v0.1.0-beta · now accepting freelancers
          </div>

          {/* Headline */}
          <h1
            className="fade-up mx-auto mt-8 max-w-5xl text-center text-[clamp(2.5rem,7.5vw,6.25rem)] font-semibold leading-[0.98] tracking-[-0.03em]"
            style={{ animationDelay: "120ms" }}
          >
            <span className="block">
              Ship <span className="text-primary">proposals</span>.
            </span>
            <span className="block">
              Sign <span className="text-primary">contracts</span>.
            </span>
            <span className="block">
              Get <span className="text-primary">paid</span>
              <span className="text-muted-foreground"> -</span> 0% fees.
            </span>
          </h1>

          {/* Sub */}
          <p
            className="fade-up mx-auto mt-8 max-w-2xl text-center text-base text-muted-foreground sm:text-lg"
            style={{ animationDelay: "240ms" }}
          >
            The operating system for independent professionals. Invoicing,
            contracts, proposals, projects, and client portals - one
            workspace, for $19/mo.
          </p>

          {/* Waitlist + secondary CTA */}
          <div
            className="fade-up mx-auto mt-10 flex max-w-xl flex-col items-center gap-4"
            style={{ animationDelay: "360ms" }}
          >
            <div className="w-full">
              <TechWaitlist source="hero" buttonLabel="Join beta" />
            </div>
            <div className="flex items-center gap-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
              <a href="#features" className="transition-colors hover:text-foreground">
                See the stack →
              </a>
              <span className="opacity-30">|</span>
              <span>Free tier, no card required</span>
            </div>
          </div>

          {/* Terminal preview block */}
          <div
            className="fade-up mx-auto mt-16 max-w-4xl"
            style={{ animationDelay: "480ms" }}
          >
            <div className="glow-primary overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl">
              {/* Window chrome */}
              <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
                <div className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-destructive/60" />
                  <span className="size-2.5 rounded-full bg-primary/40" />
                  <span className="size-2.5 rounded-full bg-tertiary/60" />
                </div>
                <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                  ~/payshield · main
                </div>
                <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                  live
                </div>
              </div>
              {/* Terminal body */}
              <div className="grid grid-cols-1 gap-0 md:grid-cols-2">
                <div className="space-y-3 p-6 font-[family-name:var(--font-tech-mono)] text-[12px] leading-relaxed">
                  <div className="text-muted-foreground">
                    <span className="text-primary/80">$</span> payshield proposal new
                  </div>
                  <div className="text-muted-foreground">
                    ↳ drafted <span className="text-foreground">prp_0021</span>
                  </div>
                  <div className="text-muted-foreground">
                    <span className="text-primary/80">$</span> payshield proposal send --to acme
                  </div>
                  <div className="text-muted-foreground">
                    ↳ sent · viewed <span className="text-tertiary">12m later</span>
                  </div>
                  <div className="text-muted-foreground">
                    <span className="text-primary/80">$</span> payshield proposal accept prp_0021
                  </div>
                  <div className="text-muted-foreground">
                    ↳ contract <span className="text-foreground">ctr_0007</span> + project{" "}
                    <span className="text-foreground">prj_0013</span> created
                  </div>
                  <div className="text-muted-foreground">
                    <span className="text-primary/80">$</span> payshield invoice send m01
                  </div>
                  <div className="text-muted-foreground">
                    ↳ <span className="text-tertiary">paid</span> in 2 days
                    <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
                  </div>
                </div>
                <div className="space-y-3 border-l border-border/60 p-6">
                  <MockMilestones />
                  <MockInvoice />
                </div>
              </div>
            </div>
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
              { v: "14d", l: "faster to get paid*" },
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
        </div>
      </section>

      {/* ─── What is PayShield? (AI-extractable definition) ───── */}
      <section
        id="what-is-payshield"
        aria-labelledby="what-is-payshield-heading"
        className="relative border-t border-border/60 bg-surface-low/20"
      >
        <div className="mx-auto max-w-4xl px-6 py-20 sm:py-24">
          <Reveal>
            <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              §01a - The definition
            </div>
            <h2
              id="what-is-payshield-heading"
              className="mb-5 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl"
            >
              What is PayShield?
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground sm:text-xl">
              PayShield is an all-in-one platform for independent freelancers
              that combines invoicing, contracts, proposals, project tracking,
              and token-based client portals in a single workspace. It replaces
              5+ separate tools with one subscription at $19/month, with zero
              platform fees on client payments.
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
              §01b - The problem
            </div>
            <h2
              id="late-payment-problem-heading"
              className="max-w-3xl text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl"
            >
              Freelancers lose thousands to late payments every year.
            </h2>
          </Reveal>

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

      {/* ─── Features ──────────────────────────────────────────── */}
      <section id="features" className="relative border-t border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
          <Reveal className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                <span className="inline-block h-px w-8 bg-primary/60" />
                §02 - The modules
              </div>
              <h2 className="max-w-2xl text-3xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
                Every part of the freelance workflow,{" "}
                <span className="text-primary">native</span>.
              </h2>
            </div>
            <p className="max-w-sm text-muted-foreground">
              Stop duct-taping five different tools together. PayShield replaces
              your invoicing app, your contract tool, your proposal builder, and
              your client portal - simultaneously.
            </p>
          </Reveal>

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
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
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
      </section>

      {/* ─── The stack ─────────────────────────────────────────── */}
      <section id="stack" className="relative border-t border-border/60 bg-surface-low/30">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                <span className="inline-block h-px w-8 bg-primary/60" />
                §03 - Inside the box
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
                  href="#waitlist"
                  className="group inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-4 py-2.5 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground transition-all hover:border-primary/50 hover:bg-background"
                >
                  Join the beta
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </a>
              </div>
            </Reveal>

            <Reveal className="lg:col-span-7" delay={0.15}>
              <div className="glow-primary overflow-hidden rounded-xl border border-border/60 bg-background/60 backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-border/60 bg-background/60 px-4 py-2.5">
                  <div className="font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                    payshield.config.ts
                  </div>
                  <div className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                    read-only
                  </div>
                </div>
                <pre className="overflow-x-auto p-6 font-[family-name:var(--font-tech-mono)] text-[12px] leading-relaxed">
                  <code>
                    <span className="text-primary/70">export default</span>{" "}
                    <span className="text-foreground">{`{`}</span>
                    {"\n"}
                    {"  "}
                    <span className="text-muted-foreground">// your business, assembled.</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">invoicing</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-tertiary">{`"auto-numbered, reminders, late-fees"`}</span>
                    <span className="text-muted-foreground">,</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">contracts</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-tertiary">{`"clause library, e-sign, presets"`}</span>
                    <span className="text-muted-foreground">,</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">proposals</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-tertiary">{`"tracked, accepted → contract"`}</span>
                    <span className="text-muted-foreground">,</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">projects</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-tertiary">{`"milestones, change orders, revisions"`}</span>
                    <span className="text-muted-foreground">,</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">portal</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-tertiary">{`"token-link, no login required"`}</span>
                    <span className="text-muted-foreground">,</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">ai</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-tertiary">{`"contract summaries, demand letters"`}</span>
                    <span className="text-muted-foreground">,</span>
                    {"\n"}
                    {"  "}
                    <span className="text-primary">fees</span>
                    <span className="text-muted-foreground">:</span>{" "}
                    <span className="text-foreground">0</span>
                    <span className="text-muted-foreground">,</span>{" "}
                    <span className="text-muted-foreground">// yes, zero.</span>
                    {"\n"}
                    <span className="text-foreground">{`}`}</span>
                  </code>
                </pre>
              </div>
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
              §04 - Pricing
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
              <p className="mt-4 text-sm text-muted-foreground">
                For freelancers just getting started.
              </p>
              <TechPricingCta tier="free" label="Join waitlist" />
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
              <p className="mt-4 text-sm text-muted-foreground">
                For established freelancers who mean business.
              </p>
              <TechPricingCta tier="pro" label="Join waitlist for Pro" />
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
        </div>
      </section>

      {/* ─── FAQ ───────────────────────────────────────────────── */}
      <section id="faq" className="relative border-t border-border/60 bg-surface-low/30">
        <div className="mx-auto max-w-3xl px-6 py-24 sm:py-32">
          <Reveal className="mb-14 text-center">
            <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              §05 - Queries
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

      {/* ─── Final CTA ─────────────────────────────────────────── */}
      <section
        id="waitlist"
        className="relative overflow-hidden border-t border-border/60"
      >
        <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
        <div className="tech-grid tech-grid-mask pointer-events-none absolute inset-0" aria-hidden />
        <Reveal className="relative mx-auto max-w-4xl px-6 py-24 text-center sm:py-32" y={24}>
          <div className="mb-4 inline-flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
            <span className="inline-block h-px w-8 bg-primary/60" />
            §06 - The dispatch
            <span className="inline-block h-px w-8 bg-primary/60" />
          </div>
          <h2 className="mx-auto max-w-2xl text-4xl font-semibold leading-[1.02] tracking-tight sm:text-6xl">
            Run the <span className="text-primary">business</span>,
            <br /> not the admin.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-muted-foreground">
            Join the closed beta. We&apos;re letting freelancers in in small
            batches so every invite gets a proper welcome.
          </p>
          <div className="mx-auto mt-10 max-w-xl">
            <TechWaitlist source="cta-band" buttonLabel="Take a seat" />
          </div>
          <div className="mt-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            no card · no spam · unsubscribe anytime
          </div>
        </Reveal>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <StaggerGroup
          className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-12 md:grid-cols-3"
          staggerChildren={0.1}
        >
          <StaggerItem>
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt=""
                width={24}
                height={24}
                className="size-6 rounded-[5px]"
                aria-hidden
              />
              <span className="font-semibold">PayShield</span>
            </div>
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">
              The operating system for independent professionals. One platform.
              Zero fees.
            </p>
          </StaggerItem>
          <StaggerItem className="font-[family-name:var(--font-tech-mono)] text-[11px] leading-relaxed text-muted-foreground">
            <div className="mb-3 text-[10px] uppercase tracking-widest text-foreground">
              // links
            </div>
            <div className="flex flex-col gap-1.5">
              <a href="#features" className="hover:text-foreground">
                features
              </a>
              <a href="#stack" className="hover:text-foreground">
                the stack
              </a>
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
              // contact
            </div>
            <a href="mailto:hello@payshield.app" className="hover:text-foreground">
              hello@payshield.app
            </a>
          </StaggerItem>
        </StaggerGroup>
        <div className="border-t border-border/60">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
            <span>
              // payshield v0.1.0-beta · © {new Date().getFullYear()}
            </span>
            <span className="opacity-60">built for the independent</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
