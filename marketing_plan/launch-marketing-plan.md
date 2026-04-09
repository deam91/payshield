# PayShield Comprehensive Launch & Marketing Plan

**Date:** 2026-04-07 **Product:** PayShield - Freelancer Business Platform
**Stage:** Phase 1 Beta (transitioning from MVP invoicing tool to full platform)
**Target:** Independent freelancers (designers, developers, consultants) and
small agencies in EU **Pricing:** Free tier + Pro at €19/mo or €190/yr **Tech:**
Next.js 16, Supabase, pgvector, OpenRouter AI, Vercel hosting **Team:** Solo
founder / small team, EU-based (Spain, autónomo)

---

## 1. Pre-Launch Fixes (Must Ship Before Any Public Launch)

Based on the Phase 1 audit report, these are categorized by launch-blocking
severity.

### P0 - Absolute blockers (no public launch without these)

1. **Create client portal page** - `src/app/portal/[token]/page.tsx` does not
   exist. All three API routes work but there is no UI. Clients literally cannot
   view milestones or approve work. This is a core differentiator being
   marketed.

2. **Wire `triggerEmbedding()` calls** - The embedding pipeline is fully
   implemented but never triggered. Without embeddings, the AI matching engine
   returns zero results. Files needing the call:
   - `src/app/api/case-studies/route.ts` (POST)
   - `src/app/api/specialty-stack/route.ts` (POST)
   - `src/app/api/settings/profile/route.ts` (POST)
   - `src/app/api/proposals/accept/route.ts`

3. **Enforce revision limit in portal** -
   `src/app/api/portal/[token]/milestones/[id]/revision/route.ts` accepts
   unlimited revisions. Clients can abuse this. One-line fix but critical for
   trust.

4. **Add project ownership validation** - `src/app/api/milestones/route.ts` and
   `src/app/api/change-orders/route.ts` do not verify the project belongs to the
   authenticated user. Security issue.

5. **Add missing tier enforcement** - Case studies POST and specialty-stack POST
   skip tier checks. Free users get cryptic Supabase errors instead of
   structured upgrade prompts.

### P1 - Should fix before public launch (not blocking private beta)

6. **Implement proposal PDF generation** - Currently returns 501. Proposals are
   a Pro differentiator; PDF export is expected.

7. **Fix AI matching silent failures** - `src/app/api/matching/run/route.ts`
   swallows all errors with bare `catch {}`. Users see match_score=0 with no
   explanation.

8. **Apply match preferences in matching API** - The preferences form exists and
   saves data, but the matching algorithm ignores it entirely.

9. **Add notifications for proposal accept** - Users get no notification when a
   proposal is accepted.

10. **Filter matches page to pending by default** - Currently shows all statuses
    mixed together.

### P2 - Nice to have for launch polish

11. Implement proof-of-work cards (DB + types exist, no UI)
12. Add timeout to matching API (currently hangs if OpenRouter is slow)
13. Replace admin client with anon client in public profile route

### Landing page (currently does not exist)

14. **Build a marketing landing page** - There is no public-facing page at all.
    The app goes straight to login/signup. This is the single biggest marketing
    blocker.

---

## 2. Launch Phases - Where PayShield Is and What Comes Next

### Current State Assessment

PayShield is currently at the **end of Internal/Alpha** stage. The Phase 1
platform features have been built but contain critical gaps (embedding pipeline
disconnected, client portal UI missing, proposal PDF stubbed). There are no
external users testing the new platform features yet.

### Phase 1: Internal Testing (NOW - Week 1-2)

- Fix all P0 blockers listed above
- The founder uses the platform end-to-end with real client work
- Test the full auto-flow: proposal → contract → signing → project → milestones
  → portal
- Verify embedding pipeline generates vectors and matching returns meaningful
  results
- **Exit criteria:** All P0 items fixed, founder has successfully completed one
  full workflow cycle

### Phase 2: Private Alpha (Weeks 3-5)

- Invite 5-10 freelancer friends/colleagues to use the platform with real
  projects
- Fix P1 issues based on feedback
- Focus on: onboarding friction, core workflow bugs, upgrade prompt
  effectiveness
- Set up a simple feedback channel (email thread, Telegram group, or Notion
  form)
- **Exit criteria:** At least 3 users have completed the proposal-to-project
  workflow, NPS collected

### Phase 3: Closed Beta (Weeks 6-10)

- Open a waitlist landing page (see Section 3)
- Invite 25-50 users from waitlist + freelancer communities
- Implement proposal PDF generation
- Build the landing page and basic blog
- Start the content engine (see Section 6)
- Track activation metrics: signup → first invoice, signup → first proposal
- **Exit criteria:** 30+ active users, <5% critical bug rate, landing page live

### Phase 4: Open Beta / Early Access (Weeks 11-16)

- Remove invite requirement, anyone can sign up
- Launch on BetaList, IndieHackers
- "Early Access" badge on the product - signals it is usable but evolving
- Begin email marketing, social content
- Implement proof-of-work cards, brief quality scoring
- **Exit criteria:** 200+ signups, 10%+ free-to-Pro conversion, stable
  infrastructure

### Phase 5: Public Launch (Weeks 17-20)

- Product Hunt launch
- Press / blog coverage push
- Remove "Early Access" label
- Full pricing page live
- Referral program activated
- **Exit criteria:** 500+ signups, sustainable growth channel identified

### Suggested Timeline Summary

| Phase         | Timeline        | Key Milestone                                |
| ------------- | --------------- | -------------------------------------------- |
| Internal      | Apr 7 – Apr 20  | P0 fixes complete, founder dogfooding        |
| Private Alpha | Apr 21 – May 11 | 10 real users, core bugs squashed            |
| Closed Beta   | May 12 – Jun 15 | 50 users, landing page live, content started |
| Early Access  | Jun 16 – Jul 13 | 200+ signups, BetaList launch                |
| Public Launch | Jul 14 – Aug 3  | Product Hunt, 500+ signups                   |

---

## 3. Landing Page & Website

### Pages Needed

**Phase 1 (for Closed Beta - Week 6):**

1. **Landing/Home page** - Hero, value prop, feature overview, pricing, CTA
2. **Waitlist page** (can be a section of landing page) - Email capture with
   PostHog tracking
3. **Pricing page** (can be a section initially, separate page later)

**Phase 2 (for Early Access - Week 11):** 4. **Features page** - Detailed
breakdown of each feature area 5. **Blog** - SEO content (see Section 6) 6.
**About page** - Founder story, EU-based, privacy-first

**Phase 3 (for Public Launch - Week 17):** 7. **Public freelancer directory** -
SEO-driven listing of public profiles (`/directory`) 8. **Template gallery** -
Free contract/invoice/proposal templates (lead magnet) 9. **Changelog** - Public
updates feed

### Key Messaging & Positioning

**Primary positioning:** "The business platform freelancers actually want to use

- from proposal to payment, without platform fees."

**Hero headline options (test via A/B):**

- "Run your freelance business, not your admin"
- "From proposal to paid - zero platform fees"
- "The Shopify for freelancers. Everything except the bank account."

**Three core value pillars:**

1. **Automate the busywork** - Proposal auto-flows into contract, contract
   auto-flows into project with milestones. No re-typing.
2. **Get matched, not spammed** - AI matching shows 3-5 curated freelancers per
   project, not 500 generic bids.
3. **Your brand, not ours** - Client portal, invoices, and public profile show
   your business name. No PayShield branding forced on your clients.

**Differentiator messaging against specific competitors:**

- vs. Upwork/Fiverr: "Zero commission. Zero bidding wars. You keep 100% of what
  you earn."
- vs. Bonsai/HoneyBook: "Proposal → contract → project in one click. No manual
  re-entry."
- vs. Moxie/AND CO: "AI matching finds clients for you. Built for EU freelancers
  with EUR pricing."

**Social proof strategy (pre-launch):**

- Alpha/beta user testimonials (even 3-5 are enough)
- "Built by a freelancer, for freelancers" founder story
- Specific workflow time savings: "Create a proposal and get a signed contract
  in under 10 minutes"

### SEO Considerations

**Technical SEO (already partially in place):**

- Public profile pages (`/[slug]`) already have SEO meta tags - good foundation
- Ensure sitemap.xml is generated and submitted
- Add structured data (JSON-LD) for: Organization, SoftwareApplication, FAQPage
  on landing page

**Page-level SEO:**

- Landing page targets: "freelancer invoicing tool", "freelancer business
  platform"
- Each public profile targets: "[skill] freelancer [location]" (e.g., "Next.js
  developer Madrid")
- Blog targets long-tail keywords (see Section 6)
- Directory page targets: "find freelance [skill]", "hire [skill] freelancer"

**URL structure:**

- `/` - Landing page
- `/blog/[slug]` - Blog posts
- `/templates/[type]` - Template gallery (contract templates, invoice templates)
- `/directory` - Public freelancer directory
- `/[slug]` - Individual freelancer profiles (already exists)
- `/pricing` - Dedicated pricing page

---

## 4. Pricing Strategy

### Current Pricing Assessment: €19/mo / €190/yr

**The €19/mo price point is well-positioned.** Here is the competitive
landscape:

| Competitor      | Price                                 | What You Get                                   | Notes                                                        |
| --------------- | ------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| Bonsai          | $21/mo (Starter), $32/mo (Pro)        | Invoicing, contracts, proposals, time tracking | No AI matching. Templates locked behind Pro.                 |
| HoneyBook       | $19/mo (Starter), $39/mo (Essentials) | CRM, invoicing, contracts, scheduling          | Forces HoneyBook branding. No milestone tracking.            |
| AND CO (Fiverr) | Free (limited), $24/mo                | Invoicing, contracts, time tracking            | Acquired by Fiverr, uncertain future. Limited features.      |
| Moxie           | $31/mo (Solo), $59/mo (Team)          | CRM, invoicing, contracts, project management  | More expensive. Targets agencies more than solo freelancers. |
| Plutio          | $19/mo (Solo), $39/mo (Studio)        | All-in-one workspace                           | Broad but shallow features.                                  |

**PayShield at €19/mo offers significantly more value than competitors at the
same price point** - AI matching, auto-flow (proposal → contract → project),
client portal with no forced branding, and EU-native EUR pricing. The
competitors either charge more for equivalent features (Bonsai Pro at $32, Moxie
at $31) or offer less at the same price (HoneyBook Starter, Plutio Solo).

### Recommendation: Keep €19/mo but refine the strategy

1. **€19/mo is correct for EU freelancers.** It is below the psychological €20
   threshold, competitive with Bonsai/HoneyBook, and affordable for a freelancer
   earning €2000-5000/mo (less than 1% of revenue).

2. **Annual discount (€190/yr = €15.83/mo effective, saving €38/yr = 17%
   discount)** - The 17% discount is reasonable. Consider increasing to €180/yr
   (21% discount, €15/mo effective) for a cleaner number and stronger incentive.
   €180 is a round number that is easier to process mentally.

3. **Do NOT add a middle tier yet.** Two tiers (Free + Pro) is ideal for a solo
   founder. A third tier adds pricing page complexity, support burden, and
   decision paralysis. Only consider a third tier after reaching 500+ paying
   users and identifying a clear segment that needs more (e.g., agencies with
   team features).

4. **Future consideration: usage-based AI credits.** If AI matching/summary
   costs become significant, consider a model where free users get 3 AI
   matches/month and Pro gets unlimited. This makes the AI the value driver for
   upgrades, not just quantity limits.

### Free Tier Limits Analysis

Current free tier limits:

- 3 invoices/month - **Good.** Enough to experience value (a freelancer with 1-2
  clients can get by initially), creates natural upgrade pressure by month 2-3.
- 1 contract/month - **Good.** Forces upgrade quickly for anyone with multiple
  clients.
- 3 active projects - **Good.** Realistic for a small freelancer, creates
  upgrade need as they grow.
- 2 case studies - **Slightly tight.** Consider raising to 3. Two feels
  arbitrary; three gives enough to showcase a range.
- 10 specialty tags - **Fine.** Generous enough to not feel restricted.
- 5 milestones per project - **Good.** Enough for simple projects, creates
  friction for complex ones.
- Proposals: Pro only - **This is the right call.** Proposals are the premium
  feature. Let free users see that proposals exist but gate creation.

**Key insight:** The free tier should be generous enough that a freelancer can
run their business for 1-2 months before hitting walls. The current limits
achieve this. The upgrade trigger should feel like "I'm growing and need more"
not "this tool is crippled."

### Value Metric Analysis

The most effective SaaS value metric aligns price with the customer's success.
For PayShield:

- **Current metric: feature access + quantity limits** - This works for the
  current stage.
- **Ideal long-term metric: number of active clients/projects** - As a
  freelancer gets more clients, they get more value from PayShield and naturally
  need more invoices/contracts/projects. This is already implicitly how the
  limits work.
- **Avoid per-invoice pricing** - Freelancers are allergic to transaction fees
  (it is the #1 complaint about Upwork/Fiverr).

---

## 5. Paywall & Upgrade CRO

### Current Paywall Assessment

PayShield has three upgrade touchpoints already built:

1. **`UpgradeBanner` component** - Contextual banner shown when limits are
   approached ("You've used 3 of 3 invoices this month"). Appears on invoices
   and contracts list pages.
2. **`UsageMeter` component** - Sidebar widget showing usage bars with color
   coding (green → amber → red). Includes "Upgrade to Pro" link.
3. **Upgrade page** - Full comparison of Free vs Pro with monthly/yearly toggle
   and Stripe checkout.

**What is working:**

- Contextual messaging (shows specific limit hit, not generic "upgrade")
- GA4/PostHog tracking on upgrade clicks (feature-level attribution)
- Visual urgency (red bar when at limit)

**What is missing or could be improved:**

### Recommended Paywall Trigger Points

| Trigger Point                       | When                                 | Message                                                                                                                               | Priority                            |
| ----------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| **Hard wall: Invoice limit**        | 3rd invoice created                  | "You've created 3 of 3 free invoices this month. Upgrade for unlimited."                                                              | Already exists                      |
| **Hard wall: Contract limit**       | 1st contract created                 | "You've used your 1 free contract this month."                                                                                        | Already exists                      |
| **Hard wall: Proposal creation**    | Click "New Proposal"                 | Show proposal builder preview (greyed out) with overlay: "Proposals are a Pro feature. Auto-flow from proposal → contract → project." | Needs implementation                |
| **Soft wall: AI summary**           | Click "Generate Summary" on contract | Show a blurred/placeholder summary with "See what AI thinks of this contract - upgrade to Pro"                                        | Partially exists (tier gate in API) |
| **Soft wall: Clause library**       | View contract editor                 | Show clause library sidebar with lock icons. Let user read clause descriptions but not add them.                                      | Partially exists                    |
| **Soft wall: Matching preferences** | Open match preferences               | Show the form with Pro badge. Allow viewing but not saving.                                                                           | Partially exists                    |
| **Milestone limit**                 | 5th milestone in a project           | "Complex project? Pro gives you unlimited milestones and change orders."                                                              | Needs implementation                |
| **Usage meter at 80%**              | 2 of 3 invoices used                 | Amber color on meter + subtle "Running low" tooltip                                                                                   | Exists (amber at 80%)               |
| **Post-action upgrade prompt**      | After sending first invoice          | "Nice! Your first invoice is sent. Pro users also get 5-stage payment reminders and demand letters."                                  | Does not exist - high value         |
| **Client portal share**             | When user shares portal link         | "Your client portal works! Pro removes the revision limit cap and adds unlimited milestones."                                         | Does not exist                      |

### Upgrade Flow Recommendations

1. **Add a "celebration + upsell" moment after first invoice send.** The user
   just accomplished something meaningful. Show a success message with a soft
   Pro pitch: "Invoice sent! Pro users get automatic escalating reminders when
   clients don't pay - from friendly nudge to formal demand letter."

2. **Add feature previews.** When a free user hits a Pro-only feature, show them
   what it looks like (blurred screenshot or disabled UI) rather than just a
   text banner. Visual previews convert 2-3x better than text-only gates.

3. **Trial consideration.** Consider a 14-day Pro trial for new signups. This
   lets users experience the full auto-flow (proposal → contract → project)
   before deciding. The risk is low - if they create proposals during the trial,
   they are already invested in the platform. Track trial-to-paid conversion
   separately in PostHog.

4. **Annual plan nudge.** On the upgrade page, pre-select the annual plan and
   show "Most popular" badge. The €38/yr savings is meaningful for
   cost-conscious freelancers.

5. **Add `upgrade_prompt_impression` tracking.** Currently only clicks are
   tracked. Track impressions too so you can calculate click-through rate on
   each upgrade prompt location.

---

## 6. Content Strategy

### Content Pillars for Freelancer Audience

1. **Getting Paid** - Invoicing, late payments, demand letters, pricing your
   services
2. **Protecting Your Work** - Contracts, scope creep, kill fees, IP transfer,
   revision limits
3. **Finding Clients** - Proposals, positioning, portfolio building, matching
4. **Running the Business** - EU taxes (autónomo, VAT), time management, tools,
   productivity
5. **Platform Updates** - Changelog, feature announcements, use cases

### Blog Topics - Searchable (SEO-driven)

These target specific search queries with purchase/tool intent:

| Topic                                               | Target Keyword                        | Search Volume Est. | Difficulty |
| --------------------------------------------------- | ------------------------------------- | ------------------ | ---------- |
| "Free Freelance Invoice Template (EU/EUR)"          | freelance invoice template            | High               | Medium     |
| "How to Write a Freelance Contract in 2026"         | freelance contract template           | High               | Medium     |
| "Freelance Proposal Template: How to Win Clients"   | freelance proposal template           | Medium             | Low        |
| "What to Do When a Client Won't Pay (EU)"           | client won't pay freelancer           | Medium             | Low        |
| "Kill Fee Clauses: Why Every Freelancer Needs One"  | kill fee clause freelancer            | Low                | Very Low   |
| "How to Handle Scope Creep as a Freelancer"         | scope creep freelancer                | Medium             | Low        |
| "Freelancer Tax Guide: Spain Autónomo 2026"         | autonomo tax spain freelancer         | Low                | Very Low   |
| "Best Invoicing Software for Freelancers in Europe" | invoicing software freelancers europe | Medium             | Medium     |
| "How to Set Your Freelance Rate (with Calculator)"  | freelance rate calculator             | Medium             | Medium     |
| "Freelance NDA Template: When You Need One"         | freelance NDA template                | Low                | Very Low   |

### Blog Topics - Shareable (Social/community-driven)

These are designed for social sharing, not necessarily SEO:

- "I lost €3,000 because I didn't have a kill fee clause. Here's what I
  learned."
- "The exact proposal template that wins me 60% of projects"
- "Why I stopped using Upwork after 3 years (and what I use instead)"
- "The 5 contract clauses every freelancer needs (and the exact wording)"
- "How I automated my freelance business and saved 10 hours per week"
- "A freelancer's guide to saying no to scope creep (scripts included)"

### Content Calendar (First 3 Months)

**Month 1 (Closed Beta):** 4 posts

- Week 1: "Free Freelance Invoice Template (EU/EUR)" - SEO anchor
- Week 2: "5 Contract Clauses Every Freelancer Needs" - shareable + SEO
- Week 3: "How to Write a Freelance Proposal That Wins" - SEO
- Week 4: "Why We Built PayShield" - founder story, shareable

**Month 2 (Early Access):** 4 posts

- Week 1: "What to Do When a Client Won't Pay (EU)" - SEO
- Week 2: "How to Handle Scope Creep" - SEO + shareable
- Week 3: "Freelance Rate Calculator for 2026" - interactive tool + SEO
- Week 4: Feature spotlight: "From Proposal to Project in One Click"

**Month 3 (Pre-Launch):** 4 posts

- Week 1: "Best Invoicing Software for EU Freelancers (2026 Comparison)" -
  competitor comparison SEO
- Week 2: "The Kill Fee Clause Every Freelancer Needs" - niche SEO
- Week 3: "How AI is Changing Freelance Client Matching" - thought leadership
- Week 4: Launch announcement post

### SEO Keyword Strategy

**Primary keywords (landing page + core pages):**

- freelancer invoicing tool / software
- freelancer business platform
- freelance contract management
- freelance proposal builder

**Long-tail keywords (blog posts):**

- freelance invoice template europe EUR
- freelance contract template EU
- how to send a demand letter freelancer
- scope creep freelancer contract
- kill fee clause template
- freelance proposal template free

**Programmatic SEO opportunity (Phase 3+):**

- `/directory/[skill]` - "Hire a [Next.js / React / UX Design] freelancer"
- `/templates/[type]` - "Free [invoice / contract / proposal] template for
  freelancers"
- Each public freelancer profile is an SEO page: `/[slug]` already has meta tags

---

## 7. Social Media Plan

### Platform Priority

1. **LinkedIn (Primary)** - Freelancers, especially consultants and B2B service
   providers, are most active here. The EU professional audience skews LinkedIn
   over X/Twitter.
2. **X/Twitter (Secondary)** - Developer and design freelancers. Good for
   founder building-in-public narrative.
3. **Instagram (Tertiary, later)** - Visual freelancers (designers,
   photographers). Only pursue after LinkedIn and X are established.

**Do NOT spread across all platforms simultaneously.** For a solo founder, focus
on LinkedIn + X for the first 6 months.

### Content Pillars & Cadence

**LinkedIn (3-4 posts/week):**

- Monday: Freelance business tip (contracts, pricing, scope management)
- Wednesday: Product update / building-in-public insight
- Friday: Community engagement (poll, question, or response to trending topic)
- Occasional: Client horror story / lesson learned (these go viral in freelancer
  communities)

**X/Twitter (daily, short-form):**

- Daily: One insight, tip, or building-in-public update
- Weekly: Thread - deeper dive on a topic (e.g., "7 clauses every freelance
  contract needs")
- Engage with freelancer community hashtags and accounts

### Content Formats That Work for Freelancer Audience

- **"Here's what I learned" posts** - Personal stories about freelancing
  mistakes
- **Carousel/slide posts (LinkedIn)** - "5 red flags in a client brief" with
  visual slides
- **Before/after** - "Before PayShield: 45 min to create a proposal. After: 10
  min, auto-generates contract."
- **Polls** - "What's your biggest admin headache as a freelancer?" (invoicing /
  contracts / finding clients / tracking time)
- **Screenshots** - Show the product UI in context of solving a real problem

### Engagement Strategy

- **Join and contribute to freelancer groups on LinkedIn** - Don't spam. Share
  genuinely useful content. Answer questions. Become known as "the freelancer
  tools person."
- **Reply to tweets from freelancer influencers** - Add value to their
  conversations.
- **Repost/quote-tweet freelancer complaints** - When someone complains about
  Upwork fees or late payments, share how you think about the problem (not a
  hard sell).
- **Build a "Freelancer Advisory Board"** - Invite 5-10 beta users to an
  exclusive Slack/Discord. They become your first advocates.

---

## 8. Email Sequences

### Current Welcome Sequence Assessment

The existing 4-email welcome drip (days 0, 2, 5, 10) is solid but has gaps:

**What works:**

- Good progression: setup → invoice → contract → upgrade pitch
- Day 10 upgrade email is well-timed (user has experienced value before being
  asked to pay)
- CTA buttons are clear and specific

**What to improve:**

1. **The sequence ignores Phase 1 features.** No mention of profiles, proposals,
   milestones, matching, or client portal. These are PayShield's
   differentiators.

2. **No behavioral branching.** Every user gets the same 4 emails regardless of
   what they have done. A user who created an invoice on day 1 should not get
   the "create your first invoice" email on day 2.

3. **Day 10 upgrade email lists features but does not anchor to a specific pain
   point.** It reads like a feature list. Better: lead with the problem ("Tired
   of chasing payments? Pro's 5-stage reminder system does it for you").

### Recommended Email Sequences

#### A. Welcome/Onboarding Sequence (Replace Current)

| Day | Subject                                                             | Trigger                        | Content                                                                       |
| --- | ------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------- |
| 0   | "Welcome to PayShield - here's your first move"                     | Signup                         | Quick-start guide: add a client, create an invoice, set up your profile       |
| 1   | "Set up your freelancer profile in 5 minutes"                       | Did NOT create profile         | Profile + specialty stack + case study setup. Explain the public profile URL. |
| 2   | "Create your first invoice (under 2 min)"                           | Did NOT create invoice         | How invoicing works, auto-numbering, PDF generation                           |
| 4   | "Protect your next project with a contract"                         | Did NOT create contract        | Contract templates, clause library preview, signing integration               |
| 7   | "How proposals save you 30 minutes per client"                      | Has created at least 1 invoice | Introduce proposal auto-flow. This is a Pro feature preview.                  |
| 10  | "You've been using PayShield for 10 days - here's what Pro unlocks" | All users                      | Specific upgrade pitch anchored to their usage data                           |

**Key change:** Make days 1, 2, and 4 conditional. If the user already completed
the action, skip that email and send the next relevant one.

#### B. Lead Nurture for Waitlist

For users who sign up for the waitlist before creating an account:

| Day        | Subject                                                  | Content                                                          |
| ---------- | -------------------------------------------------------- | ---------------------------------------------------------------- |
| 0          | "You're on the list - here's what's coming"              | What PayShield is, what makes it different, expected launch date |
| 3          | "The freelancer admin problem (and how we're fixing it)" | Problem-focused story. 35% of freelancer time lost to admin.     |
| 7          | "Sneak peek: AI matching that actually works"            | Preview of matching feature with screenshot                      |
| 14         | "Early access is opening soon"                           | Urgency + exclusive benefit for waitlist members                 |
| Launch day | "You're in - your PayShield account is ready"            | Direct CTA to sign up                                            |

#### C. Upgrade Sequences (Trigger-Based)

**Sequence C1: Limit Hit** Trigger: User hits a free tier limit (invoice,
contract, or project)

| Day | Subject                                         | Content                                                   |
| --- | ----------------------------------------------- | --------------------------------------------------------- |
| 0   | "You've hit your [invoices] limit this month"   | Acknowledge growth. Present Pro as the natural next step. |
| 2   | "What Pro freelancers do differently"           | Case study / testimonial from a Pro user                  |
| 5   | "Last chance: €190/yr saves you €38 vs monthly" | Annual plan pitch with price anchoring                    |

**Sequence C2: Feature Discovery** Trigger: User views a Pro-only feature
(proposals, clause library, AI summary) but does not upgrade

| Day | Subject                                           | Content                            |
| --- | ------------------------------------------------- | ---------------------------------- |
| 1   | "Curious about [proposals]? Here's how it works"  | Feature deep-dive with screenshots |
| 4   | "How [feature] saves freelancers [X] hours/month" | Social proof + specific benefit    |

#### D. Re-Engagement Sequence

Trigger: User has not logged in for 14+ days

| Day | Subject                              | Content                                                                     |
| --- | ------------------------------------ | --------------------------------------------------------------------------- |
| 14  | "Your PayShield account misses you"  | Light touch. Show what they have in their account (X invoices, Y projects). |
| 21  | "New in PayShield: [latest feature]" | Feature update as re-engagement hook                                        |
| 30  | "Need something different? Tell us"  | Survey link. Genuinely ask what would bring them back.                      |

---

## 9. Paid Ads Strategy

### When to Start

**Do NOT start paid ads until Phase 4 (Early Access, ~Week 11).** Reasons:

- You need a landing page first (does not exist yet)
- You need conversion tracking set up and validated (GA4 + PostHog are
  integrated but need funnel events)
- You need to know your organic conversion rate before spending money
- You need enough product stability that paid traffic does not churn immediately

### Platform Recommendations

**Tier 1 (Start here, Week 11):**

1. **Google Ads - Search** - Target high-intent keywords: "freelancer invoicing
   software", "freelance contract tool", "freelance proposal builder". These
   people are actively looking for a solution.
   - Budget: €300-500/month
   - Targeting: EU countries, English + Spanish
   - Bid on competitor brand names: "Bonsai alternative", "HoneyBook
     alternative"

**Tier 2 (Add at Week 14):** 2. **LinkedIn Ads** - Sponsored content targeting
job title "Freelancer", "Consultant", "Independent Contractor" in EU

- Budget: €200-400/month
- Format: Single image ads with product screenshots
- Warning: LinkedIn CPC is expensive (€5-15). Only viable if LTV justifies it.

**Tier 3 (Add at Week 17, Public Launch):** 3. **Twitter/X Ads** - Promoted
tweets targeting freelancer-related interests

- Budget: €100-200/month
- Format: Product screenshots, founder story threads
- Lower CPC than LinkedIn, good for awareness

### Budget Allocation (First 3 Months of Ads)

| Month   | Total Budget | Google Search | LinkedIn    | Twitter/X |
| ------- | ------------ | ------------- | ----------- | --------- |
| Month 1 | €500         | €400          | €100 (test) | -         |
| Month 2 | €700         | €400          | €200        | €100      |
| Month 3 | €1000        | €500          | €300        | €200      |

**Kill any channel that does not produce signups at <€10 CAC within 30 days.**
At €19/mo, your payback period needs to be under 3 months for sustainability.

### Targeting for Freelancers

**Google Ads keywords (exact + phrase match):**

- [freelancer invoicing software]
- [freelance invoice template]
- [freelancer contract tool]
- [freelance proposal builder]
- [bonsai alternative freelancer]
- [honeybook alternative europe]
- [upwork alternative no fees]

**LinkedIn targeting:**

- Job titles: Freelancer, Consultant, Independent Contractor, Solo Entrepreneur
- Industries: Design, Software Development, Marketing, Consulting
- Company size: Self-employed, 1-10 employees
- Geography: EU (start with UK, Germany, Netherlands, Spain, France)

### Retargeting

Set up retargeting pixels from day 1 on the landing page, even before running
ads:

- **Google Ads remarketing tag** - Retarget landing page visitors who did not
  sign up
- **LinkedIn Insight Tag** - Build audience for later LinkedIn campaigns
- **PostHog** - Already integrated, can trigger custom events for retargeting
  audiences

---

## 10. Product Hunt & Launch Platforms

### Product Hunt Preparation Checklist

**4 weeks before launch:**

- [ ] Create/update Product Hunt maker profile with founder photo + bio
- [ ] Identify and reach out to a "hunter" (someone with followers who can post
      your product)
- [ ] Prepare all assets: logo (240x240), gallery images (1270x760, up to 8),
      GIF/video demo
- [ ] Write tagline (max 60 chars): "The business platform freelancers actually
      want"
- [ ] Write description (features, differentiators, founder story)
- [ ] Prepare a special offer for PH users (e.g., 50% off first 3 months of Pro,
      or 1 month free)
- [ ] Line up 10-20 supporters who will upvote and comment genuinely on launch
      day
- [ ] Have 3-5 testimonials from beta users ready to post as comments

**Launch day:**

- [ ] Launch at 12:01 AM PT (Product Hunt resets at midnight Pacific)
- [ ] Post on all social channels within the first hour
- [ ] Email your waitlist and beta users: "We just launched on Product Hunt"
- [ ] Founder responds to EVERY comment on PH within 1 hour
- [ ] Post a "maker comment" with the backstory
- [ ] Monitor and engage all day

**Post-launch:**

- [ ] Add PH badge to landing page
- [ ] Create a recap blog post: "How we launched on Product Hunt"
- [ ] Follow up with everyone who commented

### Timing

- **Best days:** Tuesday, Wednesday, or Thursday
- **Best time of year:** Avoid major holidays, conference seasons. July is fine
  for a freelancer tool (freelancers work through summer).
- **Recommended:** Launch on PH on a Tuesday during Phase 5 (around Week 17-18)

### Other Launch Platforms

| Platform                  | When                     | Effort                                                | Expected Impact                                                          |
| ------------------------- | ------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------ |
| **BetaList**              | Week 11 (Early Access)   | Low - submit form + screenshots                       | 100-300 signups. Good for early traction.                                |
| **IndieHackers**          | Week 11                  | Medium - write a "Show IH" post with backstory        | Community engagement, 50-100 signups                                     |
| **Hacker News (Show HN)** | Week 17 (Public Launch)  | Low - write a technical post                          | High variance. Could get 0 or 5000 visits.                               |
| **AlternativeTo**         | Week 12                  | Low - add listing under Bonsai/HoneyBook alternatives | Long-term SEO + referral traffic                                         |
| **G2 / Capterra**         | Week 20+                 | Medium - need reviews first                           | Long-term. Not worth it until 10+ reviews.                               |
| **AppSumo**               | NEVER (for this product) | -                                                     | Lifetime deals attract bargain hunters, not loyal SaaS customers. Avoid. |

---

## 11. Partnerships & Borrowed Channels

### Freelancer Communities to Engage

**Online communities (high priority):**

- **r/freelance** (Reddit, 350k+ members) - Share genuinely useful content, not
  self-promotion. The "I built a tool" format works if you lead with the
  problem.
- **r/webdev**, **r/design** - Developer and designer freelancers
- **IndieHackers** - Building-in-public community. Share revenue, lessons,
  product updates.
- **Freelance Twitter/X** - Follow and engage with accounts like @freelancetips,
  @thefreelanceway
- **LinkedIn Freelancer Groups** - "Freelancers Union", "European Freelancers",
  industry-specific groups
- **Designer-specific:** Dribbble community, Behance forums
- **Developer-specific:** Dev.to, Hashnode (publish blog posts there too for
  reach)

**Offline/local (Phase 5+):**

- Coworking spaces in Barcelona/Madrid - Offer a talk or workshop on freelance
  contracts
- EU freelancer meetups - Sponsor or speak at events
- Autónomo communities in Spain - Facebook groups, local forums

### Podcast & Newsletter Opportunities

**Podcasts to pitch (freelancer/indie audience):**

- "The Freelance Way" - Interviews freelancers about tools and workflows
- "Being Freelance" - UK-based, interviews freelancers
- "IndieHackers Podcast" - Building-in-public stories
- "Startups for the Rest of Us" - Bootstrapped SaaS, relevant audience
- "Tropical MBA" - Location-independent businesses

**Newsletters to pitch:**

- "Freelance Informer" - Weekly freelance news
- "The Hustle" / "Morning Brew" - Broader but include tool roundups
- "Dense Discovery" - Design/tech curated newsletter
- "TLDR" newsletter - Tech audience

**Pitch angle:** "A solo founder in Spain built an AI-powered freelancer
platform that eliminates the 35% of time freelancers waste on admin. Zero
platform fees. Here's the story."

### Integration Partnerships

**Phase 1 (now - already built):**

- DocuSign - Already integrated for e-signatures
- Dropbox Sign - Already integrated

**Phase 2 (Early Access):**

- **Stripe** - Already used for billing. Consider adding Stripe invoicing as a
  "pay this invoice" button on sent invoices (not payment processing, just a
  link to client's own Stripe session).
- **Zapier / Make** - Create triggers for: invoice sent, contract signed,
  project created. This multiplies integrations without building them.

**Phase 3 (Post-Launch):**

- **Toggl / Clockify** - Time tracking import
- **Google Calendar** - Milestone due dates → calendar events
- **Slack** - Notifications channel for invoice viewed, contract signed,
  milestone approved
- **Notion** - Export project data to Notion databases

**Partnership pitch for integrations:** Reach out to Zapier/Make and offer to
build a PayShield integration. They feature new integrations in their
directories, which drives organic traffic.

---

## 12. Announcement Strategy

### Update Classification

**Major updates (full marketing push):**

- New feature area (proposals, matching, client portal - these are done but not
  yet launched publicly)
- New integration
- Pricing change
- Platform milestone (1000 users, etc.)

**Medium updates (blog post + social + email to relevant segment):**

- Significant feature improvement (e.g., proposal PDF generation)
- New template added to library
- Performance improvement users will notice

**Minor updates (changelog + social post):**

- Bug fixes
- UI polish
- New clause added to clause library

### Announcement Playbook

**Major update:**

1. Write a blog post explaining the feature and the problem it solves
2. Create a demo video/GIF (30-60 seconds)
3. Post on LinkedIn + X with the video
4. Email all users (segment by relevance if possible)
5. Update landing page if the feature is landing-page worthy
6. Post on IndieHackers / relevant communities

**Medium update:**

1. Write a short blog post or changelog entry
2. Post on LinkedIn + X
3. Email only users who would benefit (e.g., email about proposal PDF only to
   Pro users who have created proposals)

**Minor update:**

1. Add to public changelog
2. Optional social post

### Ongoing Momentum Tactics

- **Weekly "building in public" post** on X/LinkedIn - Share one thing you
  built, learned, or fixed. Include a screenshot.
- **Monthly "what's new" email** to all users - Recap of features shipped,
  upcoming roadmap teaser.
- **Quarterly milestone post** - "PayShield Q2 2026: X users, Y invoices sent, Z
  contracts signed." Transparency builds trust.
- **User spotlight** - Feature a freelancer who uses PayShield. Interview them,
  share their story. They share it with their network.

---

## 13. Metrics & KPIs

### Phase-by-Phase Metrics

#### Phase 2 (Private Alpha) - Weeks 3-5

| Metric                   | Target                                    | How to Track            |
| ------------------------ | ----------------------------------------- | ----------------------- |
| Active alpha users       | 5-10                                      | Supabase user count     |
| Bugs reported            | Track all, fix critical within 48h        | GitHub issues or Notion |
| Core workflow completion | 3+ users complete proposal → project flow | PostHog funnel          |
| NPS score                | 7+ (from 5-10 respondents)                | Manual survey           |

#### Phase 3 (Closed Beta) - Weeks 6-10

| Metric                                   | Target            | How to Track        |
| ---------------------------------------- | ----------------- | ------------------- |
| Total signups                            | 50+               | Supabase auth.users |
| Activation rate (signup → first invoice) | 40%+              | PostHog funnel      |
| DAU/MAU ratio                            | 20%+              | PostHog             |
| Waitlist signups                         | 200+              | Email capture form  |
| Blog traffic                             | 500+ visits/month | GA4                 |
| Free-to-Pro conversion                   | 5%+               | Stripe + PostHog    |

#### Phase 4 (Early Access) - Weeks 11-16

| Metric                               | Target                | How to Track                    |
| ------------------------------------ | --------------------- | ------------------------------- |
| Total signups                        | 200+                  | Supabase                        |
| MRR                                  | €200+ (10+ Pro users) | Stripe                          |
| Activation rate                      | 45%+                  | PostHog                         |
| Feature adoption (proposals created) | 30%+ of Pro users     | PostHog                         |
| Feature adoption (matching run)      | 20%+ of all users     | PostHog                         |
| Email open rate (welcome sequence)   | 40%+                  | Resend                          |
| Paid ad CAC                          | <€10                  | Google Ads + Stripe attribution |
| Churn rate (monthly)                 | <8%                   | Stripe                          |

#### Phase 5 (Public Launch) - Weeks 17-20

| Metric                 | Target                 | How to Track     |
| ---------------------- | ---------------------- | ---------------- |
| Total signups          | 500+                   | Supabase         |
| MRR                    | €1000+ (50+ Pro users) | Stripe           |
| Free-to-Pro conversion | 8-12%                  | Stripe + PostHog |
| Product Hunt upvotes   | 200+                   | Product Hunt     |
| Organic search traffic | 1000+ visits/month     | GA4              |
| Referral signups       | 10%+ of total          | UTM tracking     |
| Net revenue retention  | 95%+                   | Stripe           |

### Conversion Funnel Benchmarks

| Stage                                           | Benchmark             | PayShield Target |
| ----------------------------------------------- | --------------------- | ---------------- |
| Landing page → Signup                           | 3-8% (SaaS average)   | 5%               |
| Signup → Activated (first invoice created)      | 30-50%                | 40%              |
| Activated → Engaged (3+ invoices or 1 proposal) | 40-60%                | 50%              |
| Free → Pro conversion                           | 5-10% (freemium SaaS) | 8%               |
| Monthly churn (Pro)                             | 5-8% (SMB SaaS)       | 6%               |
| Annual plan adoption                            | 30-40% of Pro users   | 35%              |

### Key Events to Track in PostHog (Not All Are Tracked Yet)

Currently tracked: `upgrade_prompt_click`, `begin_checkout`

**Must add:**

- `signup_completed` - With source attribution (organic, waitlist, PH, ad)
- `onboarding_completed` - User finished onboarding flow
- `first_invoice_created` - Activation event
- `first_contract_created`
- `first_proposal_created` - Pro feature adoption
- `proposal_accepted` - Auto-flow triggered
- `matching_run` - AI feature usage
- `portal_shared` - Client portal link copied/sent
- `upgrade_prompt_impression` - Banner/meter shown (not just clicked)
- `upgrade_completed` - Stripe checkout success
- `feature_gate_hit` - Which Pro feature a free user tried to access (for
  paywall optimization)
- `invoice_sent` - Core workflow completion
- `invoice_paid` - End-to-end value delivered

### North Star Metric

**"Invoices sent per active user per month"** - This measures whether
freelancers are actually using PayShield for their real business (not just
trying it), and it directly correlates with retention and upgrade likelihood. A
freelancer who sends 3+ invoices/month through PayShield is unlikely to churn.

**Secondary North Star for Platform Phase:** "Proposals created per Pro user per
month" - Measures adoption of the new platform features beyond basic invoicing.

---

## Summary: Priority Action Items

### Tomorrow (2026-04-10) — SEO Off-Platform Track B

These are all free, form-based, and unblock nothing downstream — do them in
parallel while I build the blog infrastructure (SEO plan Track C) and draft
the first pillar guide (Track D). Most review/approve in 1-14 days, so
starting tomorrow means listings are live by the time the blog ships. Budget
~2-3 hours total of focused time.

Execution order — tackle the ones that compound (PH + G2) first, batch the
rest:

1. **Product Hunt** — claim/create the product page. Do NOT launch yet,
   launch is a Phase 5 event. Upload logo, tagline, gallery, short
   description. Line up a hunter.
2. **G2** — submit listing. Start collecting reviews from beta users
   immediately (every review is a backlink + social proof).
3. **Capterra / GetApp / Software Advice** — single form on the Gartner
   Digital Markets network, three listings at once.
4. **AlternativeTo** — list PayShield and cross-reference it under
   Bonsai, HoneyBook, and FreshBooks alternatives pages (free backlinks
   from high-intent comparison traffic).
5. **BetaList** — submit the pre-launch page. Aligns with the current
   waitlist strategy and earns a do-follow link.
6. **IndieHackers** — claim the product page + post the first
   build-in-public update. Links back to payshield.app.
7. **SaaSHub, SaaSworthy, StackShare, TinyLaunch, Fazier, Peerlist** —
   batch these. 5-10 min each, pure volume play.

Reference: all of the above are from the SEO plan in
`~/.claude/plans/drifting-waddling-globe.md` (Phase 2 — Off-platform work,
section 2.1). Verification: confirm each listing shows the backlink live
once approved; track in a simple spreadsheet (name · date submitted · date
approved · backlink live y/n).

### This Week (Week 1)

1. Fix P0 blockers: client portal page, embedding pipeline, revision limit,
   ownership checks, tier enforcement
2. Start dogfooding the full workflow with real client work

### Weeks 2-3

3. Fix P1 items: proposal PDF, matching error handling, match preferences,
   notifications
4. Build a simple landing page with email capture (waitlist)
5. Set up PostHog funnels for the conversion events listed above

### Weeks 4-6

6. Invite 5-10 alpha users
7. Write first 2 blog posts (invoice template + contract clauses)
8. Start LinkedIn posting (3x/week)
9. Set up behavioral email branching in welcome sequence

### Weeks 7-10

10. Open closed beta, invite from waitlist
11. Submit to BetaList
12. Write 4 more blog posts
13. Set up Google Ads (search only, €300-500/month)

### Weeks 11-16

14. Open early access
15. Post on IndieHackers
16. Begin upgrade email sequences
17. Add LinkedIn ads (test budget)

### Weeks 17-20

18. Product Hunt launch
19. Show HN post
20. Full marketing push
21. Activate referral program
