import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app";

// Private routes that should never be crawled or indexed by any bot.
// Single source of truth - reused for every user-agent rule below.
const privateRoutes = [
  "/dashboard/",
  "/admin/",
  "/api/",
  "/login",
  "/signup",
  "/onboarding",
  "/portal/",
  "/proposals/view/",
  "/oauth/",
  "/cdn-cgi/",            // Cloudflare internal routes (email obfuscation, etc.)
];

// Explicit allowlist for AI / LLM crawlers.
// Per-bot entries come before the wildcard so crawlers that match their own
// user-agent first (e.g. ChatGPT-User for live browsing) get a clear signal.
// Every bot is allowed the same public surface and disallowed the same private
// routes - explicit rules document intent and survive future wildcard changes.
const aiCrawlers = [
  "GPTBot",            // OpenAI - training & search
  "ChatGPT-User",      // OpenAI - ChatGPT live browsing
  "OAI-SearchBot",     // OpenAI - search index
  "PerplexityBot",     // Perplexity - search index
  "Perplexity-User",   // Perplexity - on-demand fetch
  "ClaudeBot",         // Anthropic - training
  "Claude-SearchBot",  // Anthropic - search
  "anthropic-ai",      // Anthropic - legacy name
  "Google-Extended",   // Google - Gemini / AI Overviews opt-in token
  "Applebot-Extended", // Apple - Apple Intelligence opt-in token
  "CCBot",             // Common Crawl - training data for many models
  "Bytespider",        // ByteDance - Doubao
  "Amazonbot",         // Amazon - Alexa / Rufus
  "DuckAssistBot",     // DuckDuckGo - DuckAssist
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...aiCrawlers.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: privateRoutes,
      })),
      {
        userAgent: "*",
        allow: "/",
        disallow: privateRoutes,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
