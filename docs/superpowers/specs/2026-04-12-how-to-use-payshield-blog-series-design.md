# How to Use PayShield — Blog Series Design (Hub + Spokes)

## Context

PayShield has zero onboarding docs and no product-focused blog content. All 5
existing posts target the late-payment/freelance-finance niche. This series fills
two gaps at once: (1) SEO content that ranks for product-adjacent tutorial
keywords, and (2) onboarding material that new users (and waitlist leads) can
follow to learn the platform fast.

**Goal:** 6 articles (1 hub + 5 spokes) that walk a freelancer from signup to
getting paid, with each spoke ranking independently for its own keyword cluster.

**Audience:** Freelancers evaluating PayShield or just signed up. Mix of
SEO-driven discovery and onboarding support.

**Constraints:**

- Match existing blog patterns: MD files in `content/blog/`, same frontmatter
  schema, same tone (practical, opinionated, first-person where appropriate)
- Each spoke needs HowTo JSON-LD for rich snippets
- Internal links to existing content (demand letter guide, escalation playbook,
  contract template, free tools, compare pages)
- End-of-article CTA handled by the blog template — no hardcoded CTAs in
  markdown (keep consistent with existing posts)
- Publish all 6 at once so hub links don't point to 404s

---

## Hub Article

**File:** `content/blog/how-to-use-payshield.md`

**Title:** "How to Use PayShield — The Complete Freelancer's Guide"

**seoTitle:** "How to Use PayShield: Freelancer's Guide (2026)"

**Description:** "Step-by-step overview of PayShield: signup, invoicing,
contracts, proposals, projects, and the 5-stage escalation engine. Everything you
need to get started."

**Tags:** `["payshield", "tutorial", "freelance-tools"]`

**Target keywords:** "PayShield tutorial", "how to use PayShield", "PayShield
guide"

**Word count:** ~1,500-2,000

**HowTo schema:**

```yaml
howTo:
  name: "How to use PayShield to manage your freelance business"
  description: "A complete walkthrough of PayShield's core features: invoicing, contracts, proposals, projects, and payment escalation."
  steps:
    - name: "Sign up and complete onboarding"
      text: "Create your account, set up your profile, service type, and add your first client."
    - name: "Create and send your first invoice"
      text: "Build an invoice with line items, taxes, and payment terms. Send it to your client and track views."
    - name: "Draft a contract with the clause library"
      text: "Use pre-built clauses or write custom terms. Send for e-signature via DocuSign or Dropbox Sign."
    - name: "Build a proposal that auto-flows into a contract"
      text: "Create a scoped proposal with pricing. When the client accepts, it converts to a contract and project automatically."
    - name: "Track projects with milestones and the client portal"
      text: "Break work into milestones, share a token-based portal link, and let clients approve deliverables."
    - name: "Set up the payment escalation engine"
      text: "Configure 5-stage automatic reminders from friendly nudge to AI demand letter. PayShield chases payments for you."
```

### Hub Outline

1. **Intro** (~150 words)
   - What PayShield is (one platform replacing 5+ tools)
   - What this guide covers
   - Who it's for (new users or anyone evaluating the platform)

2. **The PayShield workflow** (~300 words)
   - Visual concept: Proposal → Contract → Project → Invoice → Escalation
   - How auto-flow works (proposal acceptance triggers contract + project
     creation)
   - Free vs Pro — what's available at each tier (brief table)

3. **Signup and onboarding** (~250 words)
   - 5-step onboarding: accept ToS → profile → service type → first client →
     ready
   - What happens after: dashboard overview (stats, activity, overdue)

4. **Feature overview with spoke links** (~600 words, ~120 per feature)
   - **Invoicing** — 2-3 sentence summary + link to spoke 1
   - **Contracts** — 2-3 sentence summary + link to spoke 2
   - **Projects and client portal** — 2-3 sentence summary + link to spoke 3
   - **Proposals** — 2-3 sentence summary + link to spoke 4
   - **Escalation engine** — 2-3 sentence summary + link to spoke 5. Emphasize
     this is the differentiator.

5. **What's free vs what's Pro** (~200 words)
   - Quick comparison table (free limits vs Pro unlimited)
   - Link to pricing section on homepage

6. **Closing** (~100 words)
   - "Start with an invoice, expand from there"
   - Links to free tools for non-users
   - Links to existing pillar guides for context

### Internal links from hub

- Each spoke article (5 links)
- `/tools/demand-letter`
- `/tools/late-fee-calculator`
- `/blog/client-wont-pay-escalation-playbook`
- `/blog/freelance-contract-template`
- `/#pricing`

---

## Spoke 1: Invoicing

**File:** `content/blog/how-to-create-send-invoices-payshield.md`

**Title:** "How to Create and Send Freelance Invoices with PayShield"

**seoTitle:** "Create & Send Freelance Invoices — PayShield Tutorial"

**Description:** "Step-by-step guide to creating, sending, and tracking invoices
in PayShield. Auto-numbered, PDF-ready, with view tracking and payment
reminders."

**Tags:** `["payshield", "tutorial", "invoicing", "freelance-finance"]`

**Target keywords:** "freelance invoicing tutorial", "how to send an invoice as a
freelancer", "invoice tracking software"

**Word count:** ~2,000-2,500

**HowTo schema:**

```yaml
howTo:
  name: "How to create and send a freelance invoice with PayShield"
  description: "Create a professional invoice, send it to your client, track views, and set up automatic payment reminders."
  steps:
    - name: "Navigate to Invoices and click New Invoice"
      text: "From the dashboard sidebar, go to Invoices and click the New Invoice button."
    - name: "Fill in client, line items, and payment terms"
      text: "Select your client, add line items with descriptions and amounts, set taxes, and choose payment terms (Net 14, Net 30, etc.)."
    - name: "Preview and send"
      text: "Preview the invoice as your client will see it. Click Send to deliver it via email."
    - name: "Track views and payment status"
      text: "PayShield tracks when the client opens the invoice. Status moves from sent → viewed → paid (or overdue)."
    - name: "Set up automatic payment reminders"
      text: "Free users get a 1-stage friendly reminder. Pro users get 5-stage escalation from nudge to demand letter."
```

### Spoke 1 Outline

1. **Why invoicing matters** (~150 words)
   - The invoice is where you get paid. Most freelancers use templates or random
     tools. PayShield tracks the full lifecycle.

2. **Creating your first invoice** (~400 words)
   - Step-by-step: navigate to /invoices → new → select client → add line items
     → taxes → payment terms (Net 14, Net 30, custom)
   - Auto-numbering, currency, notes field
   - Linking to a contract or milestone (optional but recommended for Pro)

3. **Sending and tracking** (~350 words)
   - How sending works (email delivery)
   - View tracking: see when and how many times a client opened it
   - Status lifecycle: draft → sent → viewed → overdue → paid → cancelled
   - Dashboard stats: outstanding, overdue, paid this month

4. **Payment reminders and escalation** (~400 words)
   - Free tier: 1-stage friendly reminder at midpoint
   - Pro tier: 5-stage automatic escalation
     - Stage 1: Friendly nudge (~1.4 days late)
     - Stage 2: Firm reminder (~4 days)
     - Stage 3: Final reminder (~7 days)
     - Stage 4: Late fee warning + AI demand letter (~8 days)
     - Stage 5: Formal demand letter (~11 days)
   - Link to spoke 5 (escalation) for full detail
   - Link to `/tools/late-fee-calculator`

5. **Late fees** (~250 words)
   - How statutory interest works (EU, UK, US — brief)
   - How PayShield calculates late fees automatically
   - Link to `/blog/late-payment-laws-by-country`

6. **Tips** (~200 words)
   - Always set payment terms in the contract first
   - Link invoices to milestones so clients see what they're paying for
   - Export invoices as PDF or CSV (Pro)

7. **Closing** (~100 words)
   - Link back to hub
   - Link to spoke 2 (contracts) and spoke 5 (escalation)

---

## Spoke 2: Contracts

**File:** `content/blog/how-to-create-contracts-payshield.md`

**Title:** "How to Create and Sign Freelance Contracts with PayShield"

**seoTitle:** "Freelance Contracts in PayShield — Setup & E-Signature"

**Description:** "Draft contracts with a clause library, get AI plain-language
summaries, and send for e-signature via DocuSign or Dropbox Sign. Full
walkthrough."

**Tags:** `["payshield", "tutorial", "contracts", "freelance-finance"]`

**Target keywords:** "freelance contract management", "e-signature for
freelancers", "contract clause library"

**Word count:** ~2,000-2,500

**HowTo schema:**

```yaml
howTo:
  name: "How to create and sign a freelance contract with PayShield"
  description: "Draft a contract using the clause library, get an AI summary, and send for e-signature."
  steps:
    - name: "Create a new contract"
      text: "Go to Contracts, click New. Choose contract type: milestone-based, fixed-price, or retainer."
    - name: "Add clauses from the library"
      text: "Use pre-built clauses (kill fee, revision cap, IP transfer, NDA, scope lock) or write custom terms."
    - name: "Review with AI plain-language summary"
      text: "Pro users can generate an AI summary that explains the contract in plain language — useful for non-legal clients."
    - name: "Send for e-signature"
      text: "Choose DocuSign or Dropbox Sign. The client receives an email, signs digitally, and the contract moves to active."
    - name: "Track contract status"
      text: "Monitor the lifecycle: draft → sent → signing pending → signed by client → signed by both → active → completed."
```

### Spoke 2 Outline

1. **Why written contracts matter** (~150 words)
   - Handshake deals and email threads are not enforceable
   - Link to `/blog/freelance-contract-template` for template deep-dive

2. **Creating a contract** (~400 words)
   - Contract types: milestone-based, fixed-price, retainer
   - Linking to a client
   - Payment terms, late fee terms, scope definition

3. **The clause library (Pro)** (~400 words)
   - Pre-built clauses: kill fee, revision cap, scope lock, IP transfer, NDA
   - Freelancer presets (auto-populate common setups)
   - Custom clauses
   - How to combine clauses into a complete contract

4. **AI contract summaries (Pro)** (~200 words)
   - What the AI summary does (plain-language explanation of legal terms)
   - When to use it (before sending to client, or when reviewing your own
     template)

5. **E-signatures** (~300 words)
   - DocuSign vs Dropbox Sign — how to connect
   - The signing flow: send → client receives email → signs → status updates
   - Status tracking: signing_pending → signed_by_client → signed_by_both

6. **Version history and change tracking** (~200 words)
   - How edits are tracked
   - When and how to use change orders (link to spoke 3)

7. **Tips** (~150 words)
   - Always include a late-fee clause (reference the late-fee calculator)
   - Use revision caps to prevent scope creep
   - Link back to hub, link to spoke 4 (proposals auto-flow)

---

## Spoke 3: Projects and Client Portal

**File:** `content/blog/how-to-manage-projects-payshield.md`

**Title:** "How to Manage Freelance Projects and Client Portals in PayShield"

**seoTitle:** "Freelance Project Management & Client Portal — PayShield"

**Description:** "Track milestones, deliverables, and change orders. Share a
passwordless client portal where clients approve work and request revisions."

**Tags:** `["payshield", "tutorial", "project-management", "client-portal"]`

**Target keywords:** "freelance project management tool", "client portal for
freelancers", "milestone tracking freelance"

**Word count:** ~2,000-2,500

**HowTo schema:**

```yaml
howTo:
  name: "How to manage freelance projects and share a client portal"
  description: "Create a project with milestones, track deliverables, and share a token-based client portal."
  steps:
    - name: "Create a project linked to a contract"
      text: "Go to Projects, click New. Link it to a signed contract and client."
    - name: "Add milestones and deliverables"
      text: "Break the project into milestones with deadlines. Attach deliverable files to each milestone."
    - name: "Enable the client portal"
      text: "Toggle portal access on. PayShield generates a unique token URL — no client login required."
    - name: "Share the portal link"
      text: "Send the portal URL to your client. They can view progress, approve milestones, and request revisions."
    - name: "Handle change orders and revisions"
      text: "If scope changes, create a change order. Track revision requests against your revision cap."
```

### Spoke 3 Outline

1. **Why structured project tracking matters** (~150 words)
   - Prevents scope creep, gives clients visibility, protects both parties

2. **Creating a project** (~300 words)
   - Link to contract and client
   - Project status lifecycle: active → completed → archived
   - Free tier: 1 active project, 3 milestones; Pro: unlimited

3. **Milestones and deliverables** (~400 words)
   - Creating milestones with descriptions and deadlines
   - Milestone statuses: not_started → in_progress → delivered → under_review →
     approved → revision_requested
   - Attaching deliverable files with version tracking
   - How milestone completion ties to invoicing

4. **The client portal** (~400 words)
   - Token-based access: no login required, just a unique URL
   - What clients see: project status, milestones, deliverables, your branding
   - Client actions: approve milestones, request revisions, download files
   - Per-project toggle (enable/disable)
   - Freelancer branding on the portal (logo, business name)

5. **Change orders and revisions** (~300 words)
   - When scope changes: create a change order (request → send → approve/decline)
   - Revision tracking against the revision cap set in the contract
   - How this protects against scope creep

6. **Time and expense tracking** (~250 words)
   - Timer per project, billable/non-billable flagging
   - Expense categories: software, travel, equipment, office, marketing, meals
   - How tracked time rolls into invoices

7. **Tips** (~150 words)
   - Link milestones to invoices so clients know what they're paying for
   - Use the portal instead of email for deliverable approvals
   - Link back to hub, link to spoke 1 (invoicing), spoke 2 (contracts)

---

## Spoke 4: Proposals

**File:** `content/blog/how-to-create-proposals-payshield.md`

**Title:** "How to Write and Send Freelance Proposals with PayShield"

**seoTitle:** "Freelance Proposal Builder — PayShield Tutorial"

**Description:** "Build scoped proposals with pricing and timelines. When the
client accepts, PayShield auto-creates the contract and project. Full
walkthrough."

**Tags:** `["payshield", "tutorial", "proposals", "freelance-tools"]`

**Target keywords:** "freelance proposal template", "how to write a freelance
proposal", "proposal builder software"

**Word count:** ~2,000-2,500

**HowTo schema:**

```yaml
howTo:
  name: "How to write and send a freelance proposal with PayShield"
  description: "Create a proposal with scope, pricing, and timeline. Auto-flow converts accepted proposals into contracts and projects."
  steps:
    - name: "Create a new proposal"
      text: "Go to Proposals, click New. Select or add a client."
    - name: "Define scope, milestones, and pricing"
      text: "Add a project description, break deliverables into milestones, and set pricing (fixed, hourly, or per-milestone)."
    - name: "Add a timeline and terms"
      text: "Set estimated duration, payment terms, and any special conditions."
    - name: "Send the proposal to your client"
      text: "Preview and send. PayShield tracks when the client views it."
    - name: "Client accepts — auto-flow kicks in"
      text: "When the client accepts, PayShield automatically creates a contract and project with the milestones from the proposal."
```

### Spoke 4 Outline

1. **Why proposals win work** (~150 words)
   - Professional proposals vs email quotes
   - The auto-flow advantage: no re-typing from proposal to contract to project

2. **Creating a proposal** (~400 words)
   - Select client, add project description
   - Milestone breakdown with deliverables
   - Pricing models: fixed, hourly, per-milestone
   - Timeline and duration estimates
   - Case study references within the proposal (social proof)

3. **Sending and tracking** (~250 words)
   - Preview as client sees it
   - Send via email
   - Track: viewed, accepted, declined, expired
   - Proposal templates (save and reuse)

4. **The auto-flow: proposal → contract → project** (~400 words)
   - What happens when the client clicks "Accept"
   - Contract is created with terms from the proposal
   - Project is created with milestones from the proposal
   - What the freelancer needs to do next (review contract, send for signing)
   - This is the core PayShield workflow — explain why it matters (zero re-entry)

5. **Pro features** (~200 words)
   - Proposal builder with rich formatting
   - Reusable templates
   - Free tier limitations

6. **Tips** (~150 words)
   - Keep proposals scoped — vague proposals lead to scope creep
   - Include a kill fee clause reference
   - Link back to hub, link to spoke 2 (contracts), spoke 3 (projects)

---

## Spoke 5: The Escalation Engine

**File:** `content/blog/how-to-automate-payment-reminders-payshield.md`

**Title:** "How to Automate Invoice Reminders and Late Payment Escalation with
PayShield"

**seoTitle:** "Automate Invoice Reminders & Late Payments — PayShield"

**Description:** "Set up PayShield's 5-stage escalation engine: from friendly
nudge to AI demand letter. Automatic payment reminders that chase late-paying
clients for you."

**Tags:** `["payshield", "tutorial", "late-payments", "escalation",
"demand-letters"]`

**Target keywords:** "automate invoice reminders", "late payment escalation
software", "automatic payment reminders freelance"

**Word count:** ~2,500-3,000

**HowTo schema:**

```yaml
howTo:
  name: "How to set up automatic payment escalation in PayShield"
  description: "Configure the 5-stage escalation engine to automatically chase late-paying clients from friendly reminder to demand letter."
  steps:
    - name: "Set payment terms on your invoice or contract"
      text: "Choose Net 14, Net 30, or custom terms. The escalation clock starts when the due date passes."
    - name: "Configure escalation in Settings"
      text: "Go to Settings to set your preferred escalation timing and late fee rules (jurisdiction, interest type)."
    - name: "Send the invoice — escalation is automatic"
      text: "Once an invoice goes overdue, PayShield fires the first stage automatically. No manual action needed."
    - name: "Monitor the escalation timeline"
      text: "View each invoice's escalation status: which stages have fired, what's coming next, and when."
    - name: "Customize or override"
      text: "Pause escalation, skip to a later stage, or manually send a demand letter at any point."
```

### Spoke 5 Outline

1. **The late payment problem** (~200 words)
   - Stats on freelancer late payments
   - Why manual follow-up fails (uncomfortable, inconsistent, easy to forget)
   - Link to `/blog/client-wont-pay-escalation-playbook` for the manual version

2. **Free tier: 1-stage reminders** (~200 words)
   - What you get for free: single friendly nudge at midpoint of the late window
   - When it fires, what it says
   - Why this alone isn't enough

3. **Pro tier: the 5-stage escalation engine** (~600 words)
   - **Stage 1 — Friendly reminder** (~1.4 days late): casual nudge, benefit of
     the doubt
   - **Stage 2 — Firm reminder** (~4 days): references contract, professional
     tone
   - **Stage 3 — Final reminder** (~7 days): last chance before escalation,
     explicit warning
   - **Stage 4 — Late fee warning** (~8 days): calculated statutory interest
     (EU/UK/US), AI-generated demand letter draft
   - **Stage 5 — Formal demand letter** (~11 days): full demand with principal +
     interest + flat fee, payment deadline, next steps
   - What happens at each stage (email content, tone, calculations)

4. **AI demand letters** (~300 words)
   - 5 tones: friendly, firm, formal, warning, demand
   - Auto-calculates total owed: principal + statutory interest + flat fee
   - Jurisdiction-aware: EU Directive 2011/7, UK LPCDA 1998, US contract-based
   - Link to `/tools/demand-letter` (free standalone tool)

5. **Late fee calculation** (~250 words)
   - How PayShield calculates statutory interest
   - Simple vs daily-compounding
   - ECB reference rate (EU), BoE base rate (UK), contract-based (US)
   - Link to `/tools/late-fee-calculator`
   - Link to `/blog/late-payment-laws-by-country`

6. **Controls: pause, skip, override** (~250 words)
   - Pause escalation mid-cycle (client asked for extension, dispute, etc.)
   - Skip ahead to stage 4 or 5 (client is clearly ghosting)
   - Resume paused escalation
   - Manual override: send a custom message at any stage

7. **The escalation timeline UI** (~150 words)
   - Visual timeline of past/future stages with status indicators
   - Dashboard badge showing overdue count
   - How to read the timeline

8. **Tips** (~200 words)
   - Set late fee terms in the contract before sending (spoke 2)
   - The escalation engine is set-and-forget — trust it
   - Use the free tools even before signing up to understand the calculations
   - Link back to hub, link to spoke 1 (invoicing)

---

## Cross-Linking Map

```
Hub ──→ Spoke 1 (Invoices)
   ──→ Spoke 2 (Contracts)
   ──→ Spoke 3 (Projects)
   ──→ Spoke 4 (Proposals)
   ──→ Spoke 5 (Escalation)

Spoke 1 ──→ Hub, Spoke 2, Spoke 5
           ──→ /tools/late-fee-calculator
           ──→ /blog/late-payment-laws-by-country

Spoke 2 ──→ Hub, Spoke 4, Spoke 3
           ──→ /blog/freelance-contract-template

Spoke 3 ──→ Hub, Spoke 1, Spoke 2

Spoke 4 ──→ Hub, Spoke 2, Spoke 3

Spoke 5 ──→ Hub, Spoke 1
           ──→ /tools/demand-letter
           ──→ /tools/late-fee-calculator
           ──→ /blog/client-wont-pay-escalation-playbook
           ──→ /blog/demand-letter-for-unpaid-invoices
           ──→ /blog/late-payment-laws-by-country
```

---

## SEO Requirements Per Article

- **Frontmatter:** title, seoTitle (≤60 chars), description (≤160 chars),
  publishedAt, author ("Damian Diaz"), tags, howTo
- **H1:** matches the title, contains primary keyword
- **H2s:** one per major section, keyword-rich but natural
- **Internal links:** minimum 3 per spoke (hub + 2 adjacent spokes or existing
  posts)
- **External links:** only to official tool docs (DocuSign, Dropbox Sign) if
  referenced
- **HowTo JSON-LD:** all 6 articles get it (generated from frontmatter by the
  blog template)
- **Article + BreadcrumbList JSON-LD:** handled by existing
  `src/lib/seo/schemas/article.ts`

---

## Sitemap and Indexing

- `src/app/sitemap.ts` already auto-includes all published blog posts — no
  changes needed
- After publish: request indexing in GSC for all 6 URLs
- Confirm `site:payshield.app/blog/how-to-` returns all 6 within 48-72 hrs

---

## Build Order

1. Hub article — publish first or simultaneously with all spokes
2. Spoke 5 (Escalation) — strongest differentiator, most internal links to
   existing content
3. Spoke 1 (Invoices) — most common first action
4. Spoke 2 (Contracts)
5. Spoke 3 (Projects + Portal)
6. Spoke 4 (Proposals)

Recommended: draft all 6, publish all at once so no hub link points to a 404.

---

## Verification

1. After drafting each article, validate frontmatter against
   `src/lib/blog/loader.ts` schema
2. Run `pnpm build` to confirm SSG generates all 6 pages without errors
3. Check `/sitemap.xml` includes all 6 new URLs
4. Validate HowTo + Article + BreadcrumbList JSON-LD at
   https://search.google.com/test/rich-results for each URL
5. Confirm internal links resolve (no 404s between spokes)
6. Submit all 6 URLs for indexing in Google Search Console
