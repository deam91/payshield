import { Reveal } from "@/app/(marketing)/_components/reveal";
import { StaggerGroup, StaggerItem } from "@/app/(marketing)/_components/stagger";
import { JsonLd } from "@/lib/seo/JsonLd";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Link from "next/link";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: "Free Demand Letter Generator & Late-Fee Calculator for Freelancers",
  description:
    "Free tools for freelancers chasing late payments: a demand letter generator and a statutory late-fee calculator. No signup, no email, no catch.",
  alternates: { canonical: "/tools" },
  openGraph: {
    title: "Free Demand Letter Generator & Late-Fee Calculator for Freelancers",
    description:
      "Free tools for freelancers chasing late payments. Demand letters, late-fee math, no signup.",
    type: "website",
    url: "/tools",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Demand Letter Generator & Late-Fee Calculator for Freelancers",
    description:
      "Free tools for freelancers chasing late payments. Demand letters, late-fee math, no signup.",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Tools", item: `${SITE_URL}/tools` },
  ],
};

const collectionSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Free Tools for Freelancers",
  url: `${SITE_URL}/tools`,
  description:
    "Free tools for freelancers chasing late payments: demand letter generator and late-fee calculator.",
  hasPart: [
    {
      "@type": "SoftwareApplication",
      name: "Free Demand Letter Generator",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${SITE_URL}/tools/demand-letter`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "SoftwareApplication",
      name: "Free Late-Fee Calculator",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${SITE_URL}/tools/late-fee-calculator`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ],
};

interface Tool {
  code: string;
  href: string;
  title: string;
  description: string;
  bullets: string[];
  status: "live" | "soon";
  cta: string;
}

const TOOLS: Tool[] = [
  {
    code: "demand_letter.ts",
    href: "/tools/demand-letter",
    title: "Demand Letter Generator",
    description:
      "Generate a professional demand letter for an unpaid invoice in 60 seconds. Five tones, downloadable PDF.",
    bullets: [
      "5 templates (standard → final notice)",
      "Server-rendered, abuse-proof",
      "PDF in one click",
    ],
    status: "live",
    cta: "Open the demand letter generator →",
  },
  {
    code: "late_fee.ts",
    href: "/tools/late-fee-calculator",
    title: "Late-Fee Calculator",
    description:
      "Calculate statutory late-payment interest under EU, UK, or common US rules. See exactly what your client owes.",
    bullets: [
      "EU Directive 2011/7 compliant",
      "UK LPCDA 1998 + tiered fees",
      "Simple or daily-compounding",
    ],
    status: "live",
    cta: "Open the late-fee calculator →",
  },
];

export default function ToolsIndexPage() {
  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <JsonLd id="ld-tools-collection" data={collectionSchema} />
      <JsonLd id="ld-tools-breadcrumb" data={breadcrumbSchema} />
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

      {/* ─── Top bar ───────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative flex size-6 items-center justify-center rounded-[5px] bg-primary text-primary-foreground">
              <span className="font-[family-name:var(--font-tech-mono)] text-[10px] font-bold">
                PS
              </span>
              <div className="pointer-events-none absolute inset-0 rounded-[5px] ring-1 ring-inset ring-white/20" />
            </div>
            <span className="font-semibold tracking-tight">PayShield</span>
            <span className="hidden rounded-sm border border-border/60 bg-background/80 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground sm:inline">
              /tools
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link href="/" className="transition-colors hover:text-foreground">
              ← Back to home
            </Link>
            <Link href="/tools" className="text-foreground">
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

      {/* ─── Hero ──────────────────────────────────────────────── */}
      <section className="scanline relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 mesh" aria-hidden />
        <div className="tech-grid tech-grid-mask pointer-events-none absolute inset-0" aria-hidden />

        <div className="relative mx-auto max-w-7xl px-6 pt-20 pb-12 sm:pt-28 sm:pb-16">
          <div className="fade-up mx-auto flex w-fit items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
            </span>
            §00 - free · no signup · open source-y
          </div>

          <h1
            className="fade-up mx-auto mt-8 max-w-4xl text-center text-[clamp(2.25rem,6vw,5rem)] font-semibold leading-[1] tracking-[-0.03em]"
            style={{ animationDelay: "120ms" }}
          >
            Free demand letter generator <br />
            &amp; <span className="text-primary">late-fee calculator</span>
            <span className="text-muted-foreground">.</span>
          </h1>

          <p
            className="fade-up mx-auto mt-7 max-w-2xl text-center text-base text-muted-foreground sm:text-lg"
            style={{ animationDelay: "240ms" }}
          >
            Tools for freelancers who got ghosted. We built the operating
            system for independent professionals - these are the pieces we
            ripped out and made free, because nobody should pay to chase money
            they&apos;re already owed.
          </p>

          {/* Terminal status block */}
          <div
            className="fade-up mx-auto mt-12 max-w-2xl"
            style={{ animationDelay: "360ms" }}
          >
            <div className="overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl">
              <div className="flex items-center gap-2 border-b border-border/60 bg-background/60 px-4 py-2.5">
                <div className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-destructive/60" />
                  <span className="size-2.5 rounded-full bg-primary/40" />
                  <span className="size-2.5 rounded-full bg-tertiary/60" />
                </div>
                <div className="ml-3 font-[family-name:var(--font-tech-mono)] text-[10px] text-muted-foreground">
                  ~/payshield/tools · main
                </div>
                <div className="ml-auto font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                  free
                </div>
              </div>
              <div className="space-y-2 p-5 font-[family-name:var(--font-tech-mono)] text-[12px] leading-relaxed">
                <div className="text-muted-foreground">
                  <span className="text-primary/80">$</span> ls ./tools
                </div>
                <div className="text-muted-foreground">
                  ↳{" "}
                  <span className="text-foreground">demand_letter.ts</span>{" "}
                  <span className="text-tertiary">[live]</span>
                </div>
                <div className="text-muted-foreground">
                  ↳{" "}
                  <span className="text-foreground">late_fee.ts</span>{" "}
                  <span className="text-tertiary">[live]</span>
                </div>
                <div className="text-muted-foreground">
                  <span className="text-primary/80">$</span> cat ./tools/cost.txt
                </div>
                <div className="text-muted-foreground">
                  ↳ <span className="text-tertiary">$0.00</span>
                  <span className="caret ml-1 inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Tool grid ─────────────────────────────────────────── */}
      <section className="relative border-t border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
          <Reveal className="mb-12">
            <div className="mb-4 flex items-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              §01 - The toolbox
            </div>
            <h2 className="max-w-2xl text-3xl font-semibold leading-[1.05] tracking-tight sm:text-4xl">
              Free, instant, and{" "}
              <span className="text-primary">no email required</span>.
            </h2>
          </Reveal>

          <StaggerGroup
            className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2"
            staggerChildren={0.1}
          >
            {TOOLS.map((tool, i) => {
              const isLive = tool.status === "live";
              const inner = (
                <article
                  className={`group relative h-full bg-background p-7 transition-all duration-300 ${
                    isLive
                      ? "hover:-translate-y-0.5 hover:bg-surface-low/60"
                      : "opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span>
                      {String(i + 1).padStart(2, "0")} /{" "}
                      {String(TOOLS.length).padStart(2, "0")}
                    </span>
                    <span className="text-primary/70">{tool.code}</span>
                  </div>

                  <h3 className="mt-5 flex items-center gap-3 text-2xl font-semibold tracking-tight">
                    {tool.title}
                    {!isLive && (
                      <span className="rounded-sm border border-border/60 bg-background px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                        soon
                      </span>
                    )}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {tool.description}
                  </p>

                  <ul className="mt-5 space-y-1.5 font-[family-name:var(--font-tech-mono)] text-[11px] text-muted-foreground">
                    {tool.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span className="text-primary/60">›</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 flex items-center justify-between border-t border-dashed border-border/60 pt-5 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest">
                    {isLive ? (
                      <>
                        <span className="text-tertiary">
                          <span className="mr-2 inline-block size-1.5 translate-y-[-1px] rounded-full bg-tertiary align-middle" />
                          ready
                        </span>
                        <span className="text-primary transition-transform group-hover:translate-x-0.5">
                          {tool.cta}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-muted-foreground/70">
                          <span className="mr-2 inline-block size-1.5 translate-y-[-1px] rounded-full bg-muted-foreground/40 align-middle" />
                          drafting
                        </span>
                        <span className="text-muted-foreground/60">
                          coming next
                        </span>
                      </>
                    )}
                  </div>
                </article>
              );

              return (
                <StaggerItem key={tool.code} className="bg-background">
                  {isLive ? (
                    <Link href={tool.href} className="block h-full">
                      {inner}
                    </Link>
                  ) : (
                    <div>{inner}</div>
                  )}
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* ─── Pitch band ────────────────────────────────────────── */}
      <section className="relative border-t border-border/60 bg-surface-low/30">
        <div className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
          <Reveal className="mx-auto max-w-3xl text-center">
            <div className="mb-4 flex items-center justify-center gap-3 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
              <span className="inline-block h-px w-8 bg-primary/60" />
              §02 - Why these are free
              <span className="inline-block h-px w-8 bg-primary/60" />
            </div>
            <h2 className="text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
              Because the{" "}
              <span className="text-primary">paid product</span> does the
              hard part.
            </h2>
            <p className="mt-5 text-muted-foreground sm:text-lg">
              The demand letter generator writes{" "}
              <span className="text-foreground">letter #4 of 5</span>.
              PayShield watches every invoice you send and fires the other
              four - friendly nudge → first reminder → second reminder →
              demand letter → final notice - on the right day, automatically.
            </p>

            <div className="mt-10 inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-4 py-3 font-[family-name:var(--font-tech-mono)] text-[12px]">
              <span className="text-primary/70">$</span>
              <span className="text-muted-foreground">
                payshield invoices.escalation
              </span>
              <span className="text-foreground">=</span>
              <span className="text-tertiary">&quot;automatic&quot;</span>
              <span className="caret inline-block h-[1em] w-[7px] align-text-bottom bg-primary" />
            </div>

            <div className="mt-8">
              <Link
                href="/#waitlist"
                className="group inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary"
              >
                Join the PayShield beta
                <span className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · free tools · {new Date().getFullYear()}</span>
          <Link href="/" className="hover:text-foreground">
            ← back to home
          </Link>
        </div>
      </footer>
    </div>
  );
}
