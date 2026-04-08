import type { Metadata } from "next";
import Link from "next/link";
import { JetBrains_Mono } from "next/font/google";
import { LateFeeCalculatorTool } from "./_components/late-fee-calculator-tool";
import { JsonLd } from "@/lib/seo/JsonLd";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: "Free Late-Fee Calculator for Freelancers — PayShield",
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
  },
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
            <div className="relative flex size-6 items-center justify-center rounded-[5px] bg-primary text-primary-foreground">
              <span className="font-[family-name:var(--font-tech-mono)] text-[10px] font-bold">
                PS
              </span>
              <div className="pointer-events-none absolute inset-0 rounded-[5px] ring-1 ring-inset ring-white/20" />
            </div>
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

      <LateFeeCalculatorTool />

      <section className="relative border-t border-border/60 bg-background/60">
        <div className="mx-auto max-w-3xl px-6 py-10 text-sm text-muted-foreground">
          <p>
            Know what you&apos;re owed — now chase it.{" "}
            <Link
              href="/tools/demand-letter"
              className="text-foreground underline underline-offset-4 hover:text-primary"
            >
              Generate a free demand letter for this invoice →
            </Link>
          </p>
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
