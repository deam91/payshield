import { JsonLd } from "@/lib/seo/JsonLd";
import {
  buildJurisdictionArticleSchema,
  buildJurisdictionBreadcrumb,
} from "@/lib/seo/schemas/jurisdiction";
import {
  getAllJurisdictions,
  getJurisdictionBySlug,
} from "@/lib/guides/late-payment";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Image from "next/image";
import { TrackedLink } from "@/components/analytics/tracked-link";
import Link from "next/link";
import { notFound } from "next/navigation";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

interface Props {
  params: Promise<{ country: string }>;
}

// Static generation — one page per row in content/late-payment-jurisdictions.json.
// Adding a jurisdiction = one JSON entry + a rebuild. No runtime data source.
export function generateStaticParams() {
  return getAllJurisdictions().map((j) => ({ country: j.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const j = getJurisdictionBySlug(country);
  if (!j) {
    return {
      title: "Jurisdiction not found",
      robots: { index: false, follow: false },
    };
  }

  const title = `Late Payment Law in ${j.country} — Freelancer Guide`;
  const description = `Statutory late payment interest, compensation fees, and enforcement options for freelancers owed money in ${j.country}. Based on ${j.statuteShortName}.`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/guides/late-payment/${j.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      url: `/guides/late-payment/${j.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function JurisdictionPage({ params }: Props) {
  const { country } = await params;
  const j = getJurisdictionBySlug(country);
  if (!j) notFound();

  const headline = `Late Payment Law in ${j.country}`;
  const description = `What freelancers are legally owed when a ${j.country} client pays late — statutory interest, compensation, and how to enforce it.`;

  const otherJurisdictions = getAllJurisdictions()
    .filter((x) => x.slug !== j.slug)
    .slice(0, 6);

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd
        id={`ld-jurisdiction-article-${j.slug}`}
        data={buildJurisdictionArticleSchema({
          slug: j.slug,
          country: j.country,
          headline,
          description,
        })}
      />
      <JsonLd
        id={`ld-jurisdiction-breadcrumb-${j.slug}`}
        data={buildJurisdictionBreadcrumb(j.slug, j.country)}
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
              href="/guides/late-payment"
              className="transition-colors hover:text-foreground"
            >
              ← All jurisdictions
            </Link>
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
            <Link
              href="/guides/late-payment"
              className="hover:text-foreground"
            >
              guides
            </Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{j.slug}</span>
          </nav>

          <div className="mb-4 inline-flex items-center gap-2 rounded-sm border border-border/60 bg-surface-low/50 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>{j.countryCode}</span>
            <span aria-hidden>·</span>
            <span>{j.currency}</span>
            <span aria-hidden>·</span>
            <span>{j.statuteShortName}</span>
          </div>

          <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Late Payment Law in {j.country}
          </h1>

          <p className="mt-6 text-lg text-muted-foreground">{description}</p>
        </div>
      </section>

      {/* ─── Body ──────────────────────────────────────────────── */}
      <section className="relative">
        <article className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
          <div className="prose-article space-y-14">
            {/* ── Section 1 ── */}
            <div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                What you&apos;re legally owed
              </h2>
              <p className="mt-5 text-base leading-[1.75] text-foreground/90">
                When a B2B invoice goes unpaid in {j.country}, the governing
                statute is <strong>{j.statuteName}</strong>. It gives
                freelancers and small suppliers automatic rights to statutory
                interest and a flat compensation fee on every overdue invoice
                — no contract clause required.
              </p>

              <dl className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border/60 bg-surface-low/40 p-5">
                  <dt className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    Statutory interest
                  </dt>
                  <dd className="mt-2 text-lg font-semibold text-foreground">
                    {j.interestFormula}
                  </dd>
                  <dd className="mt-1 text-base text-muted-foreground">
                    {j.effectiveRateHint}
                  </dd>
                </div>
                <div className="rounded-lg border border-border/60 bg-surface-low/40 p-5">
                  <dt className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    Flat compensation fee
                  </dt>
                  <dd className="mt-2 text-lg font-semibold text-foreground">
                    {j.flatFeeAmount}
                  </dd>
                  <dd className="mt-1 text-base text-muted-foreground">
                    {j.flatFeeLabel}
                  </dd>
                </div>
                <div className="rounded-lg border border-border/60 bg-surface-low/40 p-5">
                  <dt className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    Default payment term
                  </dt>
                  <dd className="mt-2 text-base text-foreground/90">
                    {j.defaultPaymentTerm}
                  </dd>
                </div>
                <div className="rounded-lg border border-border/60 bg-surface-low/40 p-5">
                  <dt className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    Public sector max
                  </dt>
                  <dd className="mt-2 text-base text-foreground/90">
                    {j.publicSectorMax}
                  </dd>
                </div>
              </dl>

              <p className="mt-8 text-base leading-[1.75] text-foreground/90">
                These amounts accrue automatically from the day after the
                invoice due date. You do not need a contract clause to invoke
                them — the statute creates the right directly. A contract can
                set a <em>higher</em> rate, but not a lower one.
              </p>
            </div>

            {/* ── Section 2 ── */}
            <div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                How to enforce it in {j.country}
              </h2>
              <p className="mt-5 text-base leading-[1.75] text-foreground/90">
                The primary enforcement path for freelancers in {j.country} is
                the <strong>{j.enforcementName}</strong>.
              </p>
              <p className="mt-5 text-base leading-[1.75] text-foreground/90">
                {j.enforcementBlurb}
              </p>
              <p className="mt-5 text-base leading-[1.75] text-foreground/90">
                <strong>Small claims limit:</strong> {j.smallClaimsLimit}.
              </p>
              {j.enforcementUrl && (
                <p className="mt-5 text-base leading-[1.75] text-foreground/90">
                  Official portal:{" "}
                  <a
                    href={j.enforcementUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
                  >
                    {j.enforcementUrl.replace(/^https?:\/\//, "")}
                  </a>
                </p>
              )}
            </div>

            {/* ── Section 3 ── */}
            <div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                What to do this week
              </h2>
              <ol className="mt-5 list-decimal space-y-3 pl-6 text-base leading-[1.75] text-foreground/90 marker:text-primary/60">
                <li>
                  Add a late-fee clause citing{" "}
                  <strong>{j.statuteShortName}</strong> to your contract
                  template. Use the{" "}
                  <Link
                    href="/blog/freelance-contract-template"
                    className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
                  >
                    freelance contract template
                  </Link>{" "}
                  as a starting point.
                </li>
                <li>
                  Add one line to your invoice footer:{" "}
                  <em>
                    &ldquo;Late payments accrue interest under{" "}
                    {j.statuteShortName} at {j.interestFormula}, plus a{" "}
                    {j.flatFeeAmount} {j.flatFeeLabel}.&rdquo;
                  </em>
                </li>
                <li>
                  When an invoice goes overdue, use the{" "}
                  <Link
                    href="/tools/late-fee-calculator"
                    className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
                  >
                    free late-fee calculator
                  </Link>{" "}
                  to get the exact amount owed, then send a{" "}
                  <Link
                    href="/tools/demand-letter"
                    className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
                  >
                    formal demand letter
                  </Link>{" "}
                  citing the statute. The{" "}
                  <Link
                    href="/blog/demand-letter-for-unpaid-invoices"
                    className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
                  >
                    demand letter guide
                  </Link>{" "}
                  walks through exactly what to include and what to leave out.
                </li>
                <li>
                  If the letter&apos;s deadline passes, run the{" "}
                  <Link
                    href="/blog/client-wont-pay-escalation-playbook"
                    className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
                  >
                    escalation playbook
                  </Link>{" "}
                  — or file directly via the {j.enforcementName}, which is
                  designed to be used without a lawyer for undisputed debts.
                </li>
              </ol>
            </div>

            {/* ── Section 4 ── */}
            <div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                One thing most freelancers don&apos;t know
              </h2>
              <p className="mt-5 text-base leading-[1.75] text-foreground/90">
                {j.notableFact}
              </p>
            </div>
          </div>

          {/* ─── End-of-article CTA ─────────────────────────────── */}
          <aside className="mt-16 rounded-xl border border-border/60 bg-surface-low/40 p-8">
            <div className="mb-3 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-6 bg-primary/60" />
              Don&apos;t do this math by hand
            </div>
            <h3 className="text-2xl font-semibold tracking-tight">
              Calculate what you&apos;re owed under {j.statuteShortName} — in
              sixty seconds.
            </h3>
            <p className="mt-3 text-muted-foreground">
              Plug in the invoice amount and dates. The free calculator
              handles {j.country}&apos;s statutory rate, flat fee, and accrued
              interest — and outputs a number you can paste into a demand
              letter.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <TrackedLink
                href="/tools/late-fee-calculator"
                eventName="guide_cta_click"
                eventCategory="content"
                eventLabel="late_fee_calculator"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90"
              >
                Calculate late fee <span aria-hidden>→</span>
              </TrackedLink>
              <TrackedLink
                href="/tools/demand-letter"
                eventName="guide_cta_click"
                eventCategory="content"
                eventLabel="demand_letter"
                className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-background px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-muted-foreground transition-all hover:text-foreground"
              >
                Generate demand letter
              </TrackedLink>
            </div>
          </aside>

          <p className="mt-10 text-base text-muted-foreground">
            This guide is a plain-language summary of {j.statuteShortName} as
            it applies to freelancers and small suppliers. It is not legal
            advice. For disputes over larger amounts, or anything with a
            contested fact pattern, consult a lawyer admitted in {j.country}.
          </p>
        </article>
      </section>

      {/* ─── Other jurisdictions ───────────────────────────────── */}
      <section className="relative border-t border-border/60 bg-surface-low/20">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <div className="mb-6 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
            <span className="inline-block h-px w-8 bg-primary/60" />
            Other jurisdictions
          </div>
          <ul className="divide-y divide-border/60 border-y border-border/60">
            {otherJurisdictions.map((o) => (
              <li key={o.slug}>
                <Link
                  href={`/guides/late-payment/${o.slug}`}
                  className="group flex items-center justify-between gap-4 py-5 transition-colors hover:text-primary"
                >
                  <span className="font-medium">
                    Late payment law in {o.country}
                  </span>
                  <span className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
                    read →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Link
              href="/guides/late-payment"
              className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              See all jurisdictions →
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · guides · {new Date().getFullYear()}</span>
          <Link
            href="/guides/late-payment"
            className="hover:text-foreground"
          >
            ← all jurisdictions
          </Link>
        </div>
      </footer>
    </div>
  );
}
