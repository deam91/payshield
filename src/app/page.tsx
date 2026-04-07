import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BoltIcon,
  CheckIcon,
  CursorArrowRaysIcon,
  DocumentTextIcon,
  RectangleStackIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { MarketingNav } from "./(marketing)/_components/marketing-nav";
import { WaitlistForm } from "./(marketing)/_components/waitlist-form";
import { PricingCta } from "./(marketing)/_components/pricing-cta";

export const metadata: Metadata = {
  title: "PayShield — From proposal to paid. Zero platform fees.",
  description:
    "The business platform freelancers actually want. Invoicing, contracts, proposals, projects, and client portals — all in one place. Built for EU freelancers. €19/mo.",
  openGraph: {
    title: "PayShield — From proposal to paid. Zero platform fees.",
    description:
      "The business platform freelancers actually want. Invoicing, contracts, proposals, projects, and client portals. €19/mo.",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "PayShield — From proposal to paid. Zero platform fees.",
    description:
      "The business platform freelancers actually want. Invoicing, contracts, proposals, projects, and client portals.",
  },
};

const FREE_FEATURES = [
  "Profile & public portfolio page",
  "Up to 2 case studies",
  "Up to 10 specialty tags",
  "3 invoices / month",
  "1 contract / month",
  "Up to 3 active projects",
  "5 milestones per project",
  "Client portal (no login required)",
  "1-stage invoice reminders",
  "Time & expense tracking",
];

const PRO_FEATURES = [
  "Unlimited invoices, contracts & projects",
  "Unlimited case studies & specialty tags",
  "Proposal builder with auto-flow (proposal → contract → project)",
  "Contract clause library & freelancer presets",
  "AI plain-language contract summaries",
  "Proof-of-work shareable cards",
  "Unlimited milestones & change orders",
  "5-stage escalation (reminders → late fees → demand letters)",
  "AI demand letter templates",
  "E-signatures (DocuSign / Dropbox Sign)",
  "CSV + PDF data export",
  "Priority support",
];

const PILLARS = [
  {
    icon: BoltIcon,
    title: "Automate the busywork",
    body: "Proposal auto-flows into contract. Contract auto-flows into project with milestones. No re-typing client names, scope, or pricing.",
  },
  {
    icon: SparklesIcon,
    title: "Get paid on time",
    body: "5-stage escalation chases late invoices for you — friendly reminders, late fees, and AI-generated demand letters when clients go quiet.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Your brand, not ours",
    body: "Client portal, invoices, and public profile all show your business name. Clients never see PayShield branding forced on them.",
  },
];

const FEATURES = [
  {
    icon: DocumentTextIcon,
    name: "Invoices",
    body: "Auto-numbered, PDF-ready, with line items, taxes, and escalating reminders.",
  },
  {
    icon: ShieldCheckIcon,
    name: "Contracts",
    body: "Clause library, freelancer-friendly presets, e-signatures via DocuSign or Dropbox Sign.",
  },
  {
    icon: CursorArrowRaysIcon,
    name: "Proposals",
    body: "Build, send, get accepted — then auto-flow into a signed contract and live project.",
  },
  {
    icon: RectangleStackIcon,
    name: "Projects & Milestones",
    body: "Track scope, deliverables, change orders, and revisions with clear client expectations.",
  },
  {
    icon: UsersIcon,
    name: "Client Portal",
    body: "Token-based link — no login required. Clients approve milestones and request revisions.",
  },
  {
    icon: SparklesIcon,
    name: "Public Profile",
    body: "Your own portfolio page with specialty stack, case studies, and a shareable slug. Your brand, not ours.",
  },
];

const FAQS = [
  {
    q: "How much does PayShield cost?",
    a: "Free to start — 3 invoices, 1 contract, and 3 active projects per month. Pro is €19/mo or €190/yr (save €38) and removes all limits plus unlocks proposals, AI tools, and 5-stage payment escalation.",
  },
  {
    q: "Is PayShield built for EU freelancers?",
    a: "Yes. Pricing is in EUR, invoicing supports VAT and EU tax fields, and we're built by a Spanish autónomo. English and Spanish UI from day one.",
  },
  {
    q: "Can I export my data?",
    a: "Always. Pro users get CSV and PDF exports for invoices, clients, contracts, and projects. No lock-in.",
  },
  {
    q: "Do my clients need to create an account?",
    a: "No. The client portal uses secure token links — clients click and view milestones, approve work, or request revisions without signing up.",
  },
  {
    q: "What AI features does PayShield use?",
    a: "Pro users get AI plain-language contract summaries and AI-generated demand letters for late-paying clients. We run open, cost-efficient models via OpenRouter — all AI calls go through our backend, never from the browser.",
  },
  {
    q: "When does the closed beta start?",
    a: "Rolling invites are going out now. Join the waitlist to get early access — we're letting people in in batches to keep the experience high-quality.",
  },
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MarketingNav />

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="max-w-3xl">
          <Badge className="mb-5 bg-primary/10 text-primary hover:bg-primary/10">
            Closed beta — now accepting freelancers
          </Badge>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
            From proposal to paid —{" "}
            <span className="text-primary">zero platform fees.</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground sm:text-xl">
            The business platform freelancers actually want. Invoicing, contracts, proposals,
            projects, and client portals — all in one place, for €19/mo.
          </p>
          <div className="mt-8">
            <WaitlistForm source="hero" buttonLabel="Join the waitlist" />
            <p className="mt-3 text-xs text-muted-foreground">
              No spam. One email when your spot opens. Unsubscribe anytime.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckIcon className="size-4 text-primary" /> Free tier forever
            </span>
            <span className="flex items-center gap-1.5">
              <CheckIcon className="size-4 text-primary" /> EUR-native
            </span>
            <span className="flex items-center gap-1.5">
              <CheckIcon className="size-4 text-primary" /> No platform cuts
            </span>
          </div>
        </div>
      </section>

      {/* Value pillars */}
      <section className="border-y border-border/60 bg-muted/20">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <div className="grid gap-10 md:grid-cols-3">
            {PILLARS.map((pillar) => (
              <div key={pillar.title}>
                <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <pillar.icon className="size-5" />
                </div>
                <h3 className="text-lg font-semibold">{pillar.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything you need to run your freelance business
          </h2>
          <p className="mt-4 text-muted-foreground">
            Stop duct-taping five different tools. PayShield replaces your invoicing app, your
            contract tool, your proposal builder, and your client portal — in one place.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.name}
              className="rounded-xl border border-border/60 bg-surface-low p-6"
            >
              <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <feature.icon className="size-5" />
              </div>
              <h3 className="text-base font-semibold">{feature.name}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-border/60 bg-muted/20">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Simple, honest pricing
            </h2>
            <p className="mt-4 text-muted-foreground">
              Free to start. Pro is €19/mo — or €190/yr and save €38. No transaction fees. Ever.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
            {/* Free */}
            <div className="rounded-xl border border-border/60 bg-background p-6">
              <h3 className="text-lg font-semibold">Free</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                For freelancers just getting started
              </p>
              <p className="mt-4 text-3xl font-bold">
                €0
                <span className="text-base font-normal text-muted-foreground">/mo</span>
              </p>
              <PricingCta tier="free" label="Join waitlist" />
              <ul className="mt-6 space-y-3">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            {/* Pro */}
            <div className="relative rounded-xl border-2 border-primary bg-background p-6">
              <div className="absolute -top-3 left-4">
                <Badge className="bg-primary/10 text-primary hover:bg-primary/10">
                  Recommended
                </Badge>
              </div>
              <h3 className="text-lg font-semibold">Pro</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                For established freelancers who mean business
              </p>
              <p className="mt-4 text-3xl font-bold">
                €19
                <span className="text-base font-normal text-muted-foreground">/mo</span>
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  or €190/yr
                </span>
              </p>
              <PricingCta tier="pro" label="Join waitlist for Pro" />
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Everything in Free, plus:
              </p>
              <ul className="mt-4 space-y-3">
                {PRO_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-6 py-20 sm:py-24">
        <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          Frequently asked questions
        </h2>
        <div className="mt-10 divide-y divide-border/60 rounded-xl border border-border/60">
          {FAQS.map((faq) => (
            <details key={faq.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                <span className="text-sm font-medium">{faq.q}</span>
                <span className="text-muted-foreground transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Waitlist CTA band */}
      <section
        id="waitlist"
        className="border-t border-border/60 bg-gradient-to-b from-primary/5 to-background"
      >
        <div className="mx-auto max-w-3xl px-6 py-20 text-center sm:py-24">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Ready to run your business, not your admin?
          </h2>
          <p className="mt-4 text-muted-foreground">
            Join the closed beta. We&apos;re letting freelancers in in small batches so we can
            help everyone get set up right.
          </p>
          <div className="mt-8 flex justify-center">
            <WaitlistForm source="cta-band" buttonLabel="Join waitlist" />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm">
            <span className="inline-block size-5 rounded bg-primary" aria-hidden />
            <span className="font-semibold">PayShield</span>
            <span className="text-muted-foreground">
              © {new Date().getFullYear()} PayShield. Built in Spain.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <a href="#pricing" className="hover:text-foreground">
              Pricing
            </a>
            <a href="#faq" className="hover:text-foreground">
              FAQ
            </a>
            <a href="mailto:hello@payshield.app" className="hover:text-foreground">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
