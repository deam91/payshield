# PayShield — First Page of Google Plan

## Context

You want PayShield to appear on the first page of Google for its core keywords.
The request covers both **on-platform** work (code, metadata, schema, content)
and **off-platform** work (backlinks, listings, PR, community). This plan tracks
what has shipped, what is next, and what you (the user) need to do yourself vs.
what I can ship in code.

**Status as of 2026-04-09:** Phase 0 (technical quick wins), blog infrastructure
(Track C), first pillar guide (Track D), and SEO title audit (`82ff026`) are all
shipped + deployed. **Google Search Console ✓, Bing Webmaster Tools ✓,
Cloudflare Bot Fight Mode disabled ✓, Rich Results validated ✓.** All indexation
plumbing is in place. The only remaining bottlenecks are **off-platform
authority (zero backlinks)** and **content volume (one pillar guide)** — pure
execution work from here.

---

## Progress Since Last Plan (what shipped)

### Phase 0 — Technical quick wins ✓

- `src/app/sitemap.ts` — made async, added `/about`, `/blog`, all public blog
  posts, and public profile slugs sourced from Supabase. Thin profiles (<
  50-word bio AND zero public case studies) are filtered out so the sitemap
  matches the noindex logic on the profile page.
- `src/app/[slug]/page.tsx` — added `Person` + `ProfilePage` JSON-LD. Added
  `alternates.canonical: "/${slug}"` (fixed a real bug where every profile was
  declaring canonical `/` and looking like a duplicate of the homepage). Thin
  profiles now return `robots: { index: false, follow: true }`.
- Canonical audit — confirmed `/tools`, `/tools/demand-letter`,
  `/tools/late-fee-calculator`, `/about`, and `/blog*` all set their own
  canonicals.
- H1 verification — both tool components already render a keyword-rich H1 in the
  initial server-rendered FormView state (`late-fee-calculator-tool.tsx:157`,
  `demand-letter-tool.tsx:182`). No change needed.
- `src/app/page.tsx` — homepage header nav and footer both link to `/about`,
  `/blog`, `/tools` with keyword-rich anchor text.
- `src/app/opengraph-image.tsx` — auto-generated 1200×630 gradient branded OG
  card via `next/og` ImageResponse. Removed the hardcoded `/og-image.png` TODO
  from `layout.tsx` so Next's file-convention OG is used globally.

### Track C — Blog infrastructure ✓

- `src/lib/blog/loader.ts` — file-based MD loader with gray-matter, typed
  frontmatter, reading time, draft filtering, related-posts-by-tag-overlap.
- `src/lib/seo/schemas/article.ts` — Article + BreadcrumbList + Blog JSON-LD
  builders.
- `src/app/blog/page.tsx` — blog index with `Blog` JSON-LD, tech/terminal
  aesthetic matching `/tools`.
- `src/app/blog/[slug]/page.tsx` — SSG post page (`generateStaticParams`),
  `Article` + `BreadcrumbList` JSON-LD, custom `react-markdown` components with
  full prose styling, end-of-article CTA, related posts.
- `src/app/blog/rss.xml/route.ts` — RSS 2.0 feed route.
- `src/lib/supabase/middleware.ts` — added `/blog` + `/blog/*` to the public
  route allowlist in the Supabase proxy so unauthenticated/waitlist-mode
  visitors can actually reach the blog (fixed a 307 redirect bug).

### Track D — First pillar guide ✓

- `content/blog/demand-letter-for-unpaid-invoices.md` — ~2,900 words, targets
  "demand letter for unpaid invoice" (~1.9k/mo). Two copy-paste templates,
  escalation table, internal links to the late-fee calculator + demand letter
  generator + two future pillar guides, embedded CTAs to tools and waitlist.
  **Not yet edited by Daisy.**

### Already-strong foundations (no changes needed)

- `src/app/robots.ts` — AI crawler allowlist (GPTBot, ClaudeBot, PerplexityBot,
  Google-Extended, etc.) + wildcard, with private routes disallowed.
- `src/lib/seo/JsonLd.tsx` — reusable JSON-LD wrapper with `<`-escaping for XSS.
- Root metadata in `src/app/layout.tsx` — title template, WebSite + Organization
  JSON-LD, robots directives, OG/Twitter.
- Existing schemas on homepage, about, tools index, and tool pages:
  `Organization`, `SoftwareApplication`, `Person`, `AboutPage`,
  `BreadcrumbList`, `CollectionPage`, `FAQPage`, `HowTo`, `TechArticle`.

---

## Gaps Still Blocking Page 1

### 1. Indexation ✓ UNBLOCKED

- ~~Google Search Console is not connected.~~ ✓ **Done 2026-04-09** —
  DNS-verified, sitemap submitted, priority URLs queued. Awaiting GSC data
  (impressions/position typically land 3-7 days after first crawl).
- ~~Cloudflare blocking BingBot.~~ ✓ **Done 2026-04-09** — Bot Fight Mode
  disabled.
- ~~Bing Webmaster Tools not yet set up.~~ ✓ **Done 2026-04-09** — imported from
  GSC, sitemap submitted, URL submission done, IndexNow enabled.
- ~~`sitemap.ts` not yet deployed.~~ ✓ **Done** — live
  `payshield.app/sitemap.xml` returns all 7 static URLs + public profiles.
- ~~Rich Results validation.~~ ✓ **Done 2026-04-09** — Article/BreadcrumbList,
  SoftwareApplication/FAQPage/HowTo, Person/ProfilePage all validate clean.

### 2. Zero off-platform footprint

- Zero backlinks beyond your own social profiles
- Not listed on G2, Capterra, GetApp, SaaSworthy, AlternativeTo, Product Hunt,
  BetaList, IndieHackers
- No digital PR (HARO/Qwoted/Connectively responses)
- No guest posts on freelance-adjacent publications
- No podcast placements
- No comparison content living on third-party sites

### 3. Content volume is thin (one pillar guide is not a blog)

One pillar guide does not build topical authority. Google's evaluation of "is
this site an expert on X" is corpus-based — you need at minimum 4-5 interlinking
guides plus programmatic depth to register as a legitimate resource on freelance
finance/late payments. The plan's other 3 priority guides are drafted in outline
only.

### 4. No "vs" / comparison content

Zero pages targeting comparison intent ("PayShield vs Bonsai", "PayShield vs
HoneyBook", "PayShield vs FreshBooks"). Comparison keywords are high-intent,
high-conversion, and relatively winnable because competitors won't write them
for you.

### 5. No programmatic jurisdiction pages

The demand letter + late-payment-law vertical is perfect for programmatic SEO
(one page per country × topic). Template and data source don't exist yet. Low
volume per page, high cumulative value, near-zero competition.

### 6. Core keywords still diffuse on the homepage

Homepage targets a diffuse bundle ("freelance invoicing + contracts +
proposals + portals"). Google needs one clear primary keyword per page. Not
blocking, but every new pillar guide is an opportunity to pull one clear keyword
into a dedicated surface:

- "freelance invoicing software" (2.9k/mo, medium)
- "freelance contract template" (8.1k/mo, low-medium) — **pillar guide #2**
- "late payment demand letter" (1.3k/mo, low) — **pillar guide #1 ✓**
- "freelance business management software" (500/mo, low)

---

## Prioritized Action Plan (forward-looking)

### Step 1 — Deploy + indexation ✓ COMPLETE (2026-04-09)

**1.1 — Deploy `dev` → `main`** ✓ Done. Sitemap, blog, OG image, proxy allowlist
fix, pillar guide #1, and title fixes (`82ff026`) all live on `payshield.app`.
**1.2 — Sitemap verification** ✓ Done. Live `https://payshield.app/sitemap.xml`
returns all static URLs + public profiles. **1.3 — Google Search Console** ✓
Done. DNS-verified, sitemap submitted, priority URLs queued for indexing. **1.4
— Cloudflare + Bing Webmaster Tools** ✓ Done. Bot Fight Mode disabled, Crawler
Hints on, Bing imported from GSC, sitemap submitted, URL submission done,
IndexNow enabled. **1.5 — Rich Results validation** ✓ Done.
Article/BreadcrumbList, SoftwareApplication/FAQPage/HowTo, Person/ProfilePage —
all pass clean. **1.6 — SEO title fixes** ✓ Done. All pages ≤62 chars, keywords
preserved, `seoTitle` frontmatter added to blog loader.

### Step 2 — Off-platform Track B: directory listings (TOMORROW, 2026-04-10, you, ~2-3 hrs)

Full execution list is in `marketing_plan/launch-marketing-plan.md` under
"Tomorrow (2026-04-10) — SEO Off-Platform Track B". Order:

1. Product Hunt (claim page only — do NOT launch yet)
2. G2 (submit listing, start collecting beta-user reviews)
3. Capterra / GetApp / Software Advice (Gartner network — one form, three
   listings)
4. AlternativeTo (list PayShield + cross-reference Bonsai/HoneyBook/FreshBooks)
5. BetaList (pre-launch page)
6. IndieHackers (product page + first build-in-public post)
7. Batch: SaaSHub, SaaSworthy, StackShare, TinyLaunch, Fazier, Peerlist

Track each in a spreadsheet: name · submitted · approved · backlink live (y/n).

### Step 3 — Content volume (Week 2, me drafts, you edits)

Drafting order, one per ~2 days:

**Pillar guide #2: "Freelance contract template — the complete guide"**
(`content/blog/freelance-contract-template.md`)

- Target "freelance contract template" — 8.1k/mo, the highest-volume keyword in
  the plan
- 2500-3500 words, H1 + proper H2/H3
- Embed 3-5 clause templates (scope, payment terms, IP ownership, kill fee, late
  fees)
- `Article` + `HowTo` JSON-LD
- Internal links to demand-letter guide + late-fee calculator + (future)
  late-payment-laws guide
- End-of-article CTA to the waitlist + "use the free tools" secondary CTA

**Pillar guide #3: "Client won't pay — the escalation playbook"**
(`content/blog/client-wont-pay-escalation-playbook.md`)

- Target "client won't pay freelancer" — ~880/mo, underserved
- 2000-2500 words, walks the full escalation flow: reminder → demand letter →
  collections → small claims → write-off
- Internal links to pillar #1 (demand letter guide) and the free demand letter
  generator tool

**Pillar guide #4: "Late payment laws by country"**
(`content/blog/late-payment-laws-by-country.md`)

- Target "late payment laws" — ~1.1k/mo
- Anchors the Phase 1.3 programmatic jurisdiction pages below
- EU Directive 2011/7, UK LPCDA 1998, US state overview, AU/CA mentions
- Links to each jurisdiction's programmatic sub-page (once built)

**Programmatic jurisdiction template** — parallel to guide #4:

- `src/app/guides/late-payment/[country]/page.tsx` — one template
- `content/late-payment-jurisdictions.json` — data source, start with 10-15
  countries (DE, FR, NL, ES, IT, UK, IE, US, CA, AU, plus 5 more EU)
- Each page ~600-1000 words generated from the data + a narrative template
- `Article` + `BreadcrumbList` schema, canonical, OG image

### Step 4 — Comparison pages (Week 2-3, me)

Per locked decisions:

1. `/compare/payshield-vs-bonsai` — first
2. `/compare/payshield-vs-honeybook`
3. `/compare/payshield-vs-freshbooks`
4. `/alternatives/bonsai` (ranks for "Bonsai alternatives")

Each 1500-2500 words, honest tables, pros/cons, "who should pick which".
`src/app/compare/[slug]/page.tsx` as a shared template with MDX-per-comparison
data.

### Step 5 — Core Web Vitals check (Week 2, 15 min)

- Run `https://payshield.app` + `/tools/demand-letter` +
  `/blog/demand-letter-for-unpaid-invoices` through PageSpeed Insights. Target
  90+ on mobile.
- After ~28 days of GSC data, check the "Core Web Vitals" report. LCP, INP, CLS
  all must be green.
- If any URL is slow: Next `<Image>` usage is already solid; look at
  `/globals.css` for critical CSS bloat and PostHog's load order in
  `layout.tsx`.

### Step 6 — Digital PR (ongoing, starts Week 2, you)

This is the biggest ranking lever after content, and requires your voice and
judgement:

- **HARO / Qwoted / Connectively**: 3-5 responses per week to freelance/SaaS
  queries. Every placement = 1 high-DR backlink. Budget ~30 min/week.
- **Unlinked brand mention reclamation**: Google Alerts for "PayShield", email
  site owners for the link.
- **Guest posts**: pitch Millo, Freelance Folder, Freelancers Union blog, Double
  Your Freelancing, SolidGigs. Target 1-2 placements/month.
- **Podcast tour**: pitch 10-20 indie-business/freelance podcasts. Show-notes
  backlink per episode.
- **Data study (big swing)**: scrape/survey freelancers about average
  days-to-pay by industry. Publish "State of Late Freelance Payments 2026".
  Pitch TechCrunch, The Verge, Fast Company, Forbes Contributor. One hit =
  multiple high-DR backlinks + authority. Budget $1-3k if outsourcing the data
  collection.
- **Broken link building**: find dead demand-letter/calculator resources on
  freelance blogs. Offer the tools as replacements.
- **Reddit/forums**: leverage the existing Reddit research in `marketing_plan/`.
  Genuine value-add replies with contextual links only. No spam.

### Reference: Full 10-pillar content roadmap (beyond Week 2)

Once Week 2's priority guides are out, the remaining 6 pillar guides fill out
the topical cluster. Each targets a keyword cluster, 2000-3500 words, with
embedded tool CTAs. Target publishing: 2/week once Week 2 lands.

| #  | Pillar topic                                      | Primary keyword                      | Secondary keywords                                       | Volume (est.) | Status                        |
| -- | ------------------------------------------------- | ------------------------------------ | -------------------------------------------------------- | ------------- | ----------------------------- |
| 1  | How to write a demand letter for unpaid invoices  | "demand letter for unpaid invoice"   | "overdue invoice letter", "payment demand letter"        | 1.9k/mo       | **✓ done**                    |
| 2  | Freelance contract template guide                 | "freelance contract template"        | "freelance agreement", "independent contractor contract" | 8.1k/mo       | Week 2                        |
| 3  | Client won't pay — escalation playbook            | "client won't pay freelancer"        | "small claims court freelancer"                          | 880/mo        | Week 2                        |
| 4  | Late payment laws by country                      | "late payment laws"                  | "EU late payment directive", "UK LPCDA"                  | 1.1k/mo       | Week 2 (anchors programmatic) |
| 5  | Freelance invoicing best practices                | "how to invoice as a freelancer"     | "freelance invoice template"                             | 4.4k/mo       | Week 3+                       |
| 6  | How to calculate late payment interest            | "late payment interest calculator"   | "statutory interest rate"                                | 720/mo        | Week 3+                       |
| 7  | Freelance proposal that wins clients              | "freelance proposal template"        | "freelance proposal example"                             | 2.1k/mo       | Week 4+                       |
| 8  | Freelance project management basics               | "freelance project management"       | "client scope management"                                | 1.6k/mo       | Week 4+                       |
| 9  | Freelancer tax guide (country-specific spin-offs) | "freelance taxes"                    | "self-employed tax deductions"                           | 12k/mo (hard) | Week 5+                       |
| 10 | Freelance pricing — hourly vs. fixed vs. value    | "how much to charge as a freelancer" | "freelance hourly rate"                                  | 3.6k/mo       | Week 5+                       |

### Reference: Full off-platform playbook

**Directory listings** — see `marketing_plan/launch-marketing-plan.md` →
Tomorrow (2026-04-10) — SEO Off-Platform Track B for the execution list. Beyond
that initial batch: Freelance Union resources, Freelancers Hub, Nomad List
tools, Contra's directory.

**Digital PR — big swings (Month 2+)**

- **Data study** ("State of Late Freelance Payments 2026"): scrape/survey
  freelancers about days-to-pay by industry, pitch TechCrunch/The Verge/Fast
  Company/Forbes Contributor. One placement = multiple high-DR backlinks.
- **Free tool positioning**: actively pitch the late-fee calculator + demand
  letter generator to freelance bloggers and course creators as linkable
  resources.
- **Podcast tour**: 10-20 indie-business/freelance podcasts. Show-notes backlink
  each.

**Social & community moats**

- Twitter/X: build in public, weekly "freelance finance tip" thread → branded
  search volume.
- LinkedIn: founder-led content on freelance ops.
- YouTube: "how to write a demand letter" walkthrough using the generator.
  YouTube ranks in Google too.
- Newsletter: weekly "Freelance Friday" on ConvertKit/Beehiiv.

**Entity / local SEO** — Google Business Profile is not applicable (no physical
location). Wikipedia-grade knowledge graph is 12+ months out; revisit once you
have 50+ quality backlinks.

### Measure & iterate (ongoing, starts after Step 1)

- **Google Search Console** — weekly check on impressions/clicks/CTR/position
  for the pillar keywords. Coverage tab for crawl errors.
- **Bing Webmaster Tools** — weekly.
- **Ahrefs Webmaster Tools** (free) — monthly backlink count, referring domains,
  top pages.
- **Rank tracking** — Ahrefs/SEMrush paid if budget allows; free alternative:
  Serpbear (self-hosted). Track 10 pillar keywords + 20 long-tail/programmatic
  weekly.
- **PostHog** (already installed) — blog → tool conversion, tool → signup
  conversion, blog → waitlist conversion.
- **Monthly SEO review** — what's ranking, what's stuck on page 2, what content
  to double down on.

---

## Realistic Timeline Expectations

Set expectations before you start — SEO is slow.

- **Week 1-2:** Phase 0 quick wins ship. Indexing happens within days.
- **Month 1-3:** Blog launches with 10 pillar guides + 50 programmatic pages. No
  rankings yet — crawling and evaluation is happening.
- **Month 3-6:** Long-tail keywords start ranking on page 2-3. Programmatic
  pages start winning their niche queries.
- **Month 6-9:** Pillar guides hit page 1 for low-competition keywords if
  backlinks have accumulated. Tool pages rank for branded + free-tool searches.
- **Month 9-12:** Competitive keywords (e.g., "freelance contract template")
  start cracking page 1 only if backlinks from digital PR have landed.
- **Month 12+:** Sustained page-1 presence for multiple core keywords if
  content + link building continues.

**Do not expect page 1 in week 2.** Anyone promising otherwise is lying.

---

## Critical Files

**Already shipped (reference only — do not recreate):**

- `src/app/sitemap.ts` — dynamic, includes /about, /blog, all posts, filtered
  profiles
- `src/app/opengraph-image.tsx` — default 1200×630 ImageResponse OG card
- `src/app/layout.tsx` — file-convention OG wired, root WebSite/Organization
  JSON-LD
- `src/app/page.tsx` — header nav + footer link to /blog, /about, /tools
- `src/app/[slug]/page.tsx` — Person/ProfilePage JSON-LD, thin-profile noindex,
  per-page canonical fix
- `src/app/blog/page.tsx` — blog index with Blog JSON-LD
- `src/app/blog/[slug]/page.tsx` — SSG post template with Article +
  BreadcrumbList
- `src/app/blog/rss.xml/route.ts` — RSS 2.0 feed
- `src/lib/blog/loader.ts` — file-based MD loader
- `src/lib/seo/schemas/article.ts` — Article/Breadcrumb/Blog schema builders
- `src/lib/supabase/middleware.ts` — /blog in public route allowlist (307
  bugfix)
- `content/blog/demand-letter-for-unpaid-invoices.md` — pillar guide #1

**To create next (Week 2+):**

- `content/blog/freelance-contract-template.md` — pillar guide #2 (8.1k/mo)
- `content/blog/client-wont-pay-escalation-playbook.md` — pillar guide #3
- `content/blog/late-payment-laws-by-country.md` — pillar guide #4
- `src/app/guides/late-payment/[country]/page.tsx` — programmatic template
- `content/late-payment-jurisdictions.json` — 10-15 country data rows
- `src/app/compare/[slug]/page.tsx` — comparison page template + MDX data

**To reuse:**

- `src/lib/seo/JsonLd.tsx` — schema wrapper
- `src/lib/seo/schemas/article.ts` — existing Article/Breadcrumb builders for
  programmatic + comparison pages
- Existing FAQPage/HowTo/TechArticle patterns from `src/app/tools/*/page.tsx`

---

## Verification

1. **Technical SEO verification:**
   - Run Lighthouse SEO audit on homepage + tool pages — target 100/100
   - Validate every schema at https://search.google.com/test/rich-results
   - `curl https://payshield.app/tools/demand-letter | grep canonical` to
     confirm per-page canonicals
   - Fetch sitemap at `/sitemap.xml`, confirm all intended URLs present
   - Submit sitemap in Google Search Console, monitor "Coverage" tab for errors

2. **Content indexation:**
   - Each new blog post: request indexing in GSC after publish, confirm appears
     in `site:payshield.app` search within 48-72 hrs
   - Check mobile-friendly status per URL in GSC

3. **Ranking tracking:**
   - Weekly position check on 10 pillar keywords + 20 long-tail/programmatic
   - GSC impressions trend (leading indicator — impressions grow before clicks)
   - Time-to-rank per new page: capture in a sheet

4. **Off-platform verification:**
   - Backlink count monthly via free Ahrefs Webmaster Tools or GSC "Links"
     report
   - Directory listings: confirm each shows your backlink live
   - HARO/Qwoted: track placements-sent ratio

---

## Locked decisions

- **Scope:** Both on-platform and off-platform ✓
- **Content authoring:** I draft pillar guides in MD, you edit for voice and
  accuracy ✓
- **Blog stack:** MD + file-based, content lives in `content/blog/` ✓
- **First 4 pillar guides:** demand letter (✓ drafted), freelance contract
  template, client-won't-pay playbook, late payment laws by country ✓
- **Comparison page order:** Bonsai → HoneyBook → FreshBooks ✓
- **Author bio:** "Damian Diaz, founder of PayShield" with link to /about ✓
- **Primary bottleneck (now):** Off-platform authority (zero backlinks) +
  content volume (1 pillar guide). Indexation is fully unblocked on Google +
  Bing.

## Open items to decide later

1. **Paid acceleration budget** — Product Hunt launch campaign
   (~$500), freelance data study (~$1-3k). Revisit once GSC shows first
   impressions data.
2. **Mobile nav for blog discovery** — landing page nav is `hidden md:flex` with
   no mobile menu, so /blog is unreachable from mobile landing. Decide whether
   to add a mobile menu or rely on footer links for mobile discovery.
