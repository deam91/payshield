import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { PostHogProvider, PostHogPageView } from "@posthog/next";
import { QueryProvider } from "@/lib/query";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { PostHogIdentify } from "@/components/analytics/posthog-identify";
import { Toaster } from "@/components/ui/sonner";
import { JsonLd } from "@/lib/seo/JsonLd";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

// Site-wide WebSite schema. Inherits on every page because it lives in the
// root layout. No `potentialAction: SearchAction` yet — there is no public
// search endpoint. Add one when we ship site search.
const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "PayShield",
  alternateName: "PayShield — The OS for freelancers",
  url: siteUrl,
  description:
    "All-in-one platform for independent freelancers — invoicing, contracts, proposals, projects, and client portals in a single workspace. Zero platform fees.",
  inLanguage: "en",
  publisher: {
    "@type": "Organization",
    name: "PayShield",
    url: siteUrl,
  },
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PayShield — The OS for freelancers",
    template: "%s · PayShield",
  },
  description:
    "Invoicing, contracts, proposals, projects, and client portals for independent professionals. One platform. Zero platform fees.",
  applicationName: "PayShield",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "PayShield",
    locale: "en_US",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <JsonLd id="ld-website" data={websiteSchema} />
        <PostHogProvider
          apiKey={process.env.NEXT_PUBLIC_POSTHOG_KEY!}
          clientOptions={{ api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST! }}
        >
          <Suspense fallback={null}>
            <PostHogPageView />
          </Suspense>
          <PostHogIdentify />
          <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange={false}>
            <QueryProvider>{children}</QueryProvider>
            <Toaster />
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
