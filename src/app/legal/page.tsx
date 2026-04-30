import { getAllLegalDocs } from "@/lib/legal/loader";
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

export const metadata: Metadata = {
  title: "Legal",
  description:
    "Legal Notice, Terms of Service, Privacy Policy, and Cookie Policy for PayShield.",
  alternates: { canonical: "/legal" },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function LegalIndexPage() {
  const docs = getAllLegalDocs();

  return (
    <div
      className={`dark ${techMono.variable} relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased`}
    >
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="PayShield"
              width={24}
              height={24}
              className="size-6 rounded-[5px]"
            />
            <span className="font-semibold tracking-tight">PayShield</span>
            <span className="hidden rounded-sm border border-border/60 bg-background/80 px-1.5 py-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground sm:inline">
              /legal
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative">
        <div className="mx-auto max-w-3xl px-6 pt-16 pb-10 sm:pt-24">
          <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Legal
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            The documents below govern your use of PayShield. They are written
            for clarity first; defined terms keep their meaning consistently
            across all four documents.
          </p>
        </div>
      </section>

      <section className="relative">
        <div className="mx-auto max-w-3xl px-6 pb-24">
          <ul className="divide-y divide-border/60 border-y border-border/60">
            {docs.map((d) => (
              <li key={d.slug}>
                <Link
                  href={`/legal/${d.slug}`}
                  className="group flex flex-col gap-2 py-6 transition-colors hover:text-primary sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-medium">{d.title}</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {d.description}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                    <time dateTime={d.lastUpdated}>
                      {formatDate(d.lastUpdated)}
                    </time>
                    <span className="text-primary">read →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="relative border-t border-border/60 bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
          <span>// payshield · legal · {new Date().getFullYear()}</span>
          <Link href="/" className="hover:text-foreground">
            ← home
          </Link>
        </div>
      </footer>
    </div>
  );
}
