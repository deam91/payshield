import type { Metadata } from "next";
import Link from "next/link";
import { JetBrains_Mono } from "next/font/google";
import { DemandLetterTool } from "./_components/demand-letter-tool";
import { JsonLd } from "@/lib/seo/JsonLd";

const techMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-tech-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

export const metadata: Metadata = {
  title: "Free Demand Letter Generator for Freelancers — PayShield",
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
  },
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
      text: "Choose a firm deadline — typically 7 to 14 days — by which the client must pay before further action.",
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
            <div className="relative flex size-6 items-center justify-center rounded-[5px] bg-primary text-primary-foreground">
              <span className="font-[family-name:var(--font-tech-mono)] text-[10px] font-bold">
                PS
              </span>
              <div className="pointer-events-none absolute inset-0 rounded-[5px] ring-1 ring-inset ring-white/20" />
            </div>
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

      <DemandLetterTool />

      <section className="relative border-t border-border/60 bg-background/60">
        <div className="mx-auto max-w-3xl px-6 py-10 text-sm text-muted-foreground">
          <p>
            Already know the client owes you — but not how much the late fees add up to?{" "}
            <Link
              href="/tools/late-fee-calculator"
              className="text-foreground underline underline-offset-4 hover:text-primary"
            >
              Calculate the exact statutory late fee your client owes →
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
