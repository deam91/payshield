# How to Use PayShield — Blog Series Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Write 6 blog articles (1 hub + 5 spokes) that serve as both SEO content and onboarding docs for PayShield.

**Architecture:** Pure content — 6 markdown files in `content/blog/` following the existing frontmatter schema in `src/lib/blog/loader.ts`. No code changes. Each file uses the same format as existing posts (gray-matter frontmatter, markdown body). The blog loader auto-discovers new `.md` files, and the sitemap auto-includes them.

**Tech Stack:** Markdown with YAML frontmatter (gray-matter), HowTo JSON-LD via the `howTo` frontmatter field.

**Spec:** `docs/superpowers/specs/2026-04-12-how-to-use-payshield-blog-series-design.md`

---

## File Structure

All files are new — no existing files are modified.

| File | Responsibility |
|------|---------------|
| `content/blog/how-to-use-payshield.md` | Hub article — overview of the full platform workflow with links to all 5 spokes |
| `content/blog/how-to-automate-payment-reminders-payshield.md` | Spoke 5 — escalation engine (built first — strongest differentiator) |
| `content/blog/how-to-create-send-invoices-payshield.md` | Spoke 1 — invoicing |
| `content/blog/how-to-create-contracts-payshield.md` | Spoke 2 — contracts |
| `content/blog/how-to-manage-projects-payshield.md` | Spoke 3 — projects + client portal |
| `content/blog/how-to-create-proposals-payshield.md` | Spoke 4 — proposals |

---

## Writing Guidelines (apply to every task)

These rules come from analyzing the 5 existing blog posts:

1. **Tone:** Practical, opinionated, first-person where natural. Not generic marketing copy. The opening paragraph should hook with a real problem, not "In this guide we'll cover..."
2. **Structure:** H2 sections, liberal use of bold for scannable key terms, tables for comparisons, blockquotes for scripts/templates.
3. **Internal links:** Use markdown links with relative paths: `[text](/blog/slug)`, `[text](/tools/demand-letter)`, `[text](/compare/payshield-vs-bonsai)`. Minimum 3 internal links per spoke.
4. **No hardcoded CTAs at the end** — the blog template adds these automatically.
5. **Frontmatter:** Must match the `BlogPostFrontmatter` interface in `src/lib/blog/loader.ts`:
   - `title` (string, required)
   - `seoTitle` (string, optional — use when title > 60 chars)
   - `description` (string, required — ≤160 chars)
   - `publishedAt` (ISO date string, required — use `"2026-04-12"`)
   - `updatedAt` (ISO date string, optional)
   - `author` (string, required — always `"Damian Diaz"`)
   - `tags` (string array, optional)
   - `draft` (boolean, optional — omit to publish)
   - `howTo` (object with `name`, `description`, `steps[]` — each step has `name` and `text`)
6. **Word counts:** Hub 1,500-2,000; Spokes 2,000-2,500 (Spoke 5: 2,500-3,000).
7. **No emoji** in article content.

---

## Task 1: Write Spoke 5 — Escalation Engine

The strongest differentiator and the article with the most internal links to existing content. Write first so other spokes can reference it.

**Files:**
- Create: `content/blog/how-to-automate-payment-reminders-payshield.md`

- [ ] **Step 1: Create the file with frontmatter**

```yaml
---
title: "How to Automate Invoice Reminders and Late Payment Escalation with PayShield"
seoTitle: "Automate Invoice Reminders & Late Payments — PayShield"
description: "Set up PayShield's 5-stage escalation engine: from friendly nudge to AI demand letter. Automatic payment reminders that chase late-paying clients for you."
publishedAt: "2026-04-12"
author: "Damian Diaz"
tags: ["payshield", "tutorial", "late-payments", "escalation", "demand-letters"]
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
---
```

- [ ] **Step 2: Write the article body (~2,500-3,000 words)**

Sections in order:

**Opening paragraph (~200 words):** Hook with the late payment problem. "71% of freelancers have been paid late at least once..." Why manual follow-up fails — it's uncomfortable, inconsistent, and easy to procrastinate. Link to `/blog/client-wont-pay-escalation-playbook` as the manual version of what PayShield automates.

**H2: "What you get for free: 1-stage reminders" (~200 words):** Free tier gets a single friendly nudge at the midpoint of the late-payment window. Explain when it fires and what the email says. Be honest: one reminder is better than nothing, but most chronic late-payers need more pressure.

**H2: "The Pro escalation engine: 5 stages, fully automatic" (~600 words):** Walk through all 5 stages with a subsection (bold, not H3) per stage:
- **Stage 1 — Friendly reminder (~1.4 days late):** Casual tone. "Just following up..." Benefit of the doubt.
- **Stage 2 — Firm reminder (~4 days):** References the contract. Professional, not angry.
- **Stage 3 — Final reminder (~7 days):** Explicit warning that escalation is coming.
- **Stage 4 — Late fee warning (~8 days):** Calculated statutory interest kicks in. AI demand letter draft generated.
- **Stage 5 — Formal demand letter (~11 days):** Full demand with principal + interest + flat fee. Payment deadline. Named next steps.

Include a table summarizing all 5 stages: stage name, timing, tone, what happens.

**H2: "AI demand letters" (~300 words):** 5 tones (friendly, firm, formal, warning, demand). Auto-calculates total owed: principal + statutory interest + flat fee. Jurisdiction-aware: EU Directive 2011/7, UK LPCDA 1998, US contract-based. Link to `/tools/demand-letter` — "Try it free right now, no signup required."

**H2: "How late fees are calculated" (~250 words):** Simple vs daily-compounding. ECB reference rate (EU), BoE base rate (UK), contract-governed (US). Brief comparison table. Link to `/tools/late-fee-calculator` and `/blog/late-payment-laws-by-country`.

**H2: "Controls: pause, skip, and override" (~250 words):** Pause mid-cycle (client asked for extension). Skip ahead to stage 4 or 5 (client is ghosting). Resume paused escalation. Manual send at any stage. Emphasize: you stay in control, the automation just handles the uncomfortable part.

**H2: "Reading the escalation timeline" (~150 words):** Visual timeline in the invoice detail view showing past/future stages with status indicators (scheduled, sent, paused, skipped). Dashboard badge showing count of overdue invoices.

**H2: "Tips for getting the most out of escalation" (~200 words):**
- Set late fee terms in your [contract](/blog/how-to-create-contracts-payshield) before sending the first invoice
- The engine is set-and-forget — trust it and don't second-guess stage 2
- Use the [free tools](/tools/demand-letter) to understand the calculations before signing up
- Link back to [hub](/blog/how-to-use-payshield) and [invoicing spoke](/blog/how-to-create-send-invoices-payshield)

- [ ] **Step 3: Review internal links**

Verify these links are present in the article:
- `/blog/how-to-use-payshield` (hub)
- `/blog/how-to-create-send-invoices-payshield` (spoke 1)
- `/blog/how-to-create-contracts-payshield` (spoke 2)
- `/blog/client-wont-pay-escalation-playbook` (existing)
- `/blog/demand-letter-for-unpaid-invoices` (existing)
- `/blog/late-payment-laws-by-country` (existing)
- `/tools/demand-letter` (free tool)
- `/tools/late-fee-calculator` (free tool)

- [ ] **Step 4: Commit**

```bash
git add content/blog/how-to-automate-payment-reminders-payshield.md
git commit -m "content: add spoke 5 — automate payment reminders & escalation tutorial"
```

---

## Task 2: Write Spoke 1 — Invoicing

**Files:**
- Create: `content/blog/how-to-create-send-invoices-payshield.md`

- [ ] **Step 1: Create the file with frontmatter**

```yaml
---
title: "How to Create and Send Freelance Invoices with PayShield"
seoTitle: "Create & Send Freelance Invoices — PayShield Tutorial"
description: "Step-by-step guide to creating, sending, and tracking invoices in PayShield. Auto-numbered, PDF-ready, with view tracking and payment reminders."
publishedAt: "2026-04-12"
author: "Damian Diaz"
tags: ["payshield", "tutorial", "invoicing", "freelance-finance"]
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
      text: "PayShield tracks when the client opens the invoice. Status moves from sent to viewed to paid (or overdue)."
    - name: "Set up automatic payment reminders"
      text: "Free users get a 1-stage friendly reminder. Pro users get 5-stage escalation from nudge to demand letter."
---
```

- [ ] **Step 2: Write the article body (~2,000-2,500 words)**

Sections in order:

**Opening paragraph (~150 words):** The invoice is where you get paid. Most freelancers cobble together Google Docs templates or use whatever their accounting tool spits out. PayShield tracks the full lifecycle — from the moment you click "send" to the moment the money lands.

**H2: "Creating your first invoice" (~400 words):** Step-by-step walkthrough: navigate to /invoices → click New → select client (or add one inline) → add line items with descriptions, quantities, rates → set tax rate → choose payment terms (Net 14, Net 30, Net 45, custom). Mention auto-numbering (INV-YYYY-NNN), currency selection, notes/memo field. For Pro users: link to a specific contract or milestone so the client sees exactly what they're paying for.

**H2: "Sending and tracking" (~350 words):** How sending works (email delivery with a branded view link). View tracking: PayShield records when and how many times the client opened the invoice — useful for knowing whether a "didn't get it" excuse is real. Status lifecycle table:

| Status | What it means |
|--------|--------------|
| Draft | Not sent yet — still editable |
| Sent | Delivered to client's email |
| Viewed | Client opened the invoice link |
| Overdue | Past the due date, not paid |
| Paid | Payment received, invoice closed |
| Cancelled | Voided — excluded from totals |

Dashboard stats: outstanding total, overdue amount, paid this month, hours tracked this week.

**H2: "Payment reminders and the escalation engine" (~400 words):** Free tier: 1-stage friendly reminder at the midpoint of the late-payment window. Pro tier: 5-stage automatic escalation — summarize briefly (friendly → firm → final → late fee warning → demand letter) and link to the [full escalation guide](/blog/how-to-automate-payment-reminders-payshield) for details. The key point: once you send an invoice, PayShield handles the uncomfortable follow-up for you.

**H2: "Late fees and statutory interest" (~250 words):** Brief explanation: EU law (Directive 2011/7) entitles you to 8% above the ECB reference rate + a fixed recovery fee. UK law (LPCDA 1998) gives you 8% above the BoE base rate + tiered fees. US: contract-governed, no federal statute. PayShield calculates this automatically when escalation reaches stage 4. Link to `/tools/late-fee-calculator` to try it now, link to `/blog/late-payment-laws-by-country` for the full legal breakdown.

**H2: "Tips for better invoicing" (~200 words):**
- Always set payment terms in the [contract](/blog/how-to-create-contracts-payshield) first — the invoice just enforces what was already agreed
- Link invoices to milestones so clients see what they're paying for (see [project management guide](/blog/how-to-manage-projects-payshield))
- Export invoices as PDF or CSV (Pro) for your own records
- Send invoices the day the work is delivered, not a week later — delay signals "this isn't urgent"

**Closing paragraph (~100 words):** Invoicing is the foundation. Once you're comfortable creating and sending invoices, set up your [contracts](/blog/how-to-create-contracts-payshield) and [escalation engine](/blog/how-to-automate-payment-reminders-payshield) to automate what happens before and after the invoice. For the full platform overview, see the [complete guide](/blog/how-to-use-payshield).

- [ ] **Step 3: Review internal links**

Verify these links are present:
- `/blog/how-to-use-payshield` (hub)
- `/blog/how-to-create-contracts-payshield` (spoke 2)
- `/blog/how-to-automate-payment-reminders-payshield` (spoke 5)
- `/blog/how-to-manage-projects-payshield` (spoke 3)
- `/blog/late-payment-laws-by-country` (existing)
- `/tools/late-fee-calculator` (free tool)

- [ ] **Step 4: Commit**

```bash
git add content/blog/how-to-create-send-invoices-payshield.md
git commit -m "content: add spoke 1 — freelance invoicing tutorial"
```

---

## Task 3: Write Spoke 2 — Contracts

**Files:**
- Create: `content/blog/how-to-create-contracts-payshield.md`

- [ ] **Step 1: Create the file with frontmatter**

```yaml
---
title: "How to Create and Sign Freelance Contracts with PayShield"
seoTitle: "Freelance Contracts in PayShield — Setup & E-Signature"
description: "Draft contracts with a clause library, get AI plain-language summaries, and send for e-signature via DocuSign or Dropbox Sign. Full walkthrough."
publishedAt: "2026-04-12"
author: "Damian Diaz"
tags: ["payshield", "tutorial", "contracts", "freelance-finance"]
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
      text: "Monitor the lifecycle: draft to sent to signing pending to signed by client to signed by both to active to completed."
---
```

- [ ] **Step 2: Write the article body (~2,000-2,500 words)**

Sections in order:

**Opening paragraph (~150 words):** Handshake deals and email threads are not enforceable. A good contract protects both sides and — critically for late-payment enforcement — gives you legal standing to charge interest and send demand letters. Link to `/blog/freelance-contract-template` for the clause-by-clause deep dive.

**H2: "Creating a contract" (~400 words):** Step-by-step: navigate to /contracts → New → choose type (milestone-based, fixed-price, retainer) → link to client → define scope, payment terms, late fee terms, currency. Explain each contract type briefly and when to use it. Mention that payment terms set here are what the escalation engine enforces later.

**H2: "The clause library (Pro)" (~400 words):** Pre-built clauses with one paragraph each:
- **Kill fee:** Client cancels mid-project, you still get paid a percentage of the agreed total.
- **Revision cap:** Sets a maximum number of revision rounds before additional charges kick in.
- **Scope lock:** Defines what's in scope and establishes a change-order process for anything else.
- **IP transfer:** Specifies when intellectual property transfers to the client (usually on final payment).
- **NDA:** Mutual non-disclosure for sensitive project details.

Freelancer presets: one-click setups that combine common clause bundles (e.g., "standard web project" = scope lock + revision cap + IP on payment + Net 30). Custom clauses: write your own and save for reuse.

**H2: "AI contract summaries (Pro)" (~200 words):** What it does: generates a plain-language explanation of the contract. When to use it: before sending to a non-technical client who might be intimidated by legal language, or when reviewing a template you haven't used in a while. The summary is not legal advice — it's a readability layer.

**H2: "E-signatures: DocuSign and Dropbox Sign" (~300 words):** How to connect your DocuSign or Dropbox Sign account. The signing flow: click "Send for Signature" → client receives email → opens and signs → PayShield updates the contract status. Status lifecycle:

| Status | Meaning |
|--------|---------|
| Draft | Still editing |
| Sent | Delivered, awaiting signature |
| Signing Pending | Sent to signing provider |
| Signed by Client | Client signed, you haven't yet |
| Signed by Both | Fully executed |
| Active | Work has begun |
| Completed | All obligations fulfilled |

**H2: "Version history and change tracking" (~200 words):** How edits are tracked. When to use change orders — when scope changes after the contract is signed, create a formal change order rather than editing the original. Link to [projects spoke](/blog/how-to-manage-projects-payshield) for how change orders work in practice.

**H2: "Tips" (~150 words):**
- Always include a late-fee clause — it's what gives the [escalation engine](/blog/how-to-automate-payment-reminders-payshield) legal teeth
- Use revision caps to prevent scope creep (your future self will thank you)
- If you start with a [proposal](/blog/how-to-create-proposals-payshield), the contract is created automatically with the terms from the proposal
- For the complete guide, see [How to Use PayShield](/blog/how-to-use-payshield)

- [ ] **Step 3: Review internal links**

Verify these links are present:
- `/blog/how-to-use-payshield` (hub)
- `/blog/how-to-create-proposals-payshield` (spoke 4)
- `/blog/how-to-manage-projects-payshield` (spoke 3)
- `/blog/how-to-automate-payment-reminders-payshield` (spoke 5)
- `/blog/freelance-contract-template` (existing)
- `/tools/late-fee-calculator` (free tool — in context of late fee clause)

- [ ] **Step 4: Commit**

```bash
git add content/blog/how-to-create-contracts-payshield.md
git commit -m "content: add spoke 2 — freelance contracts tutorial"
```

---

## Task 4: Write Spoke 3 — Projects and Client Portal

**Files:**
- Create: `content/blog/how-to-manage-projects-payshield.md`

- [ ] **Step 1: Create the file with frontmatter**

```yaml
---
title: "How to Manage Freelance Projects and Client Portals in PayShield"
seoTitle: "Freelance Project Management & Client Portal — PayShield"
description: "Track milestones, deliverables, and change orders. Share a passwordless client portal where clients approve work and request revisions."
publishedAt: "2026-04-12"
author: "Damian Diaz"
tags: ["payshield", "tutorial", "project-management", "client-portal"]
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
---
```

- [ ] **Step 2: Write the article body (~2,000-2,500 words)**

Sections in order:

**Opening paragraph (~150 words):** The gap between "contract signed" and "invoice sent" is where scope creep lives. Without structured tracking, the client's memory of what was agreed diverges from yours, revisions pile up, and by the time you invoice, there's a dispute. PayShield's project module bridges that gap with milestones, deliverables, and a client portal that makes progress visible to both sides.

**H2: "Creating a project" (~300 words):** Navigate to /projects → New → link to a signed contract and client. If you started with a [proposal](/blog/how-to-create-proposals-payshield), the project was already created automatically with milestones from the proposal. Project status lifecycle: active → completed → archived. Free tier: 1 active project with 3 milestones. Pro: unlimited.

**H2: "Milestones and deliverables" (~400 words):** Creating milestones: name, description, deadline. Milestone statuses:

| Status | Meaning |
|--------|---------|
| Not Started | Work hasn't begun |
| In Progress | Currently working on it |
| Delivered | Files uploaded, awaiting review |
| Under Review | Client is reviewing |
| Approved | Client signed off |
| Revision Requested | Client wants changes |

Attaching deliverable files with version tracking — upload multiple versions, the client always sees the latest. How milestone completion ties to invoicing: link a milestone to an invoice line item so the client sees exactly what they're paying for.

**H2: "The client portal" (~400 words):** Token-based access — no login, no account creation. PayShield generates a unique URL per project. What clients see: project name, milestone list with statuses, deliverable files, your branding (logo, business name). Client actions: approve a milestone, request a revision (with a comment), download deliverable files. Per-project toggle: enable or disable portal access. Emphasize: "Your brand, not ours" — the portal shows your business name, not PayShield's.

**H2: "Change orders and revisions" (~300 words):** When scope changes after the contract is signed: create a change order (request → send to client → approve/decline). This is the formal way to handle "can you also add..." requests. Revision tracking: PayShield counts revision requests per milestone against the revision cap set in your [contract](/blog/how-to-create-contracts-payshield). When the cap is reached, additional revisions trigger a notification and can be billed separately.

**H2: "Time and expense tracking" (~250 words):** Start a timer per project from the sidebar or the project detail page. Billable vs non-billable flagging. Expense tracking by category: software, travel, equipment, office, marketing, meals, other. How tracked time rolls into invoices — billable hours can be converted to invoice line items. Link to [invoicing spoke](/blog/how-to-create-send-invoices-payshield).

**H2: "Tips" (~150 words):**
- Link milestones to invoice line items so clients see what they're paying for
- Use the portal instead of email for deliverable approvals — it creates a paper trail
- Set revision caps in the contract before starting work (see [contracts guide](/blog/how-to-create-contracts-payshield))
- For the full platform overview, see [How to Use PayShield](/blog/how-to-use-payshield)

- [ ] **Step 3: Review internal links**

Verify these links are present:
- `/blog/how-to-use-payshield` (hub)
- `/blog/how-to-create-send-invoices-payshield` (spoke 1)
- `/blog/how-to-create-contracts-payshield` (spoke 2)
- `/blog/how-to-create-proposals-payshield` (spoke 4)

- [ ] **Step 4: Commit**

```bash
git add content/blog/how-to-manage-projects-payshield.md
git commit -m "content: add spoke 3 — project management & client portal tutorial"
```

---

## Task 5: Write Spoke 4 — Proposals

**Files:**
- Create: `content/blog/how-to-create-proposals-payshield.md`

- [ ] **Step 1: Create the file with frontmatter**

```yaml
---
title: "How to Write and Send Freelance Proposals with PayShield"
seoTitle: "Freelance Proposal Builder — PayShield Tutorial"
description: "Build scoped proposals with pricing and timelines. When the client accepts, PayShield auto-creates the contract and project. Full walkthrough."
publishedAt: "2026-04-12"
author: "Damian Diaz"
tags: ["payshield", "tutorial", "proposals", "freelance-tools"]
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
---
```

- [ ] **Step 2: Write the article body (~2,000-2,500 words)**

Sections in order:

**Opening paragraph (~150 words):** A proposal is not a price quote in an email. It's a scoped document that sets expectations, demonstrates professionalism, and — in PayShield — triggers a chain reaction. When a client accepts a proposal, the contract and project are created automatically. No re-typing, no copy-paste, no "wait, did we agree on Net 30 or Net 14?"

**H2: "Creating a proposal" (~400 words):** Navigate to /proposals → New → select or add a client. Add a project description that sets context. Break deliverables into milestones — these become the actual milestones in the project when the proposal is accepted. Pricing models: fixed price (one number for everything), hourly (estimated hours × rate), or per-milestone (different amounts per deliverable). Timeline and duration estimates. Case study references within the proposal — attach past work as social proof. Payment terms and any special conditions.

**H2: "Sending and tracking" (~250 words):** Preview the proposal as the client will see it. Send via email. Track status:

| Status | Meaning |
|--------|---------|
| Draft | Still editing |
| Sent | Delivered to client |
| Viewed | Client opened it |
| Accepted | Client agreed — auto-flow triggered |
| Declined | Client said no |
| Expired | Past the validity period |

Proposal templates: save a proposal as a reusable template. Customize per client, keep the structure.

**H2: "The auto-flow: proposal → contract → project" (~400 words):** This is the core PayShield workflow. Walk through what happens when the client clicks "Accept":
1. A **contract** is created with the payment terms, scope, and conditions from the proposal.
2. A **project** is created with the milestones and deliverables from the proposal.
3. The freelancer gets a notification to review the contract and send it for [e-signature](/blog/how-to-create-contracts-payshield).
4. Once the contract is signed, the project is active and [milestones](/blog/how-to-manage-projects-payshield) are ready to track.

Explain why this matters: zero re-entry means zero data drift. The contract says exactly what the proposal said. The milestones are exactly what was scoped. No transcription errors, no forgotten terms.

**H2: "Pro features" (~200 words):** Proposal builder with rich formatting (headers, bullet lists, embedded pricing tables). Reusable templates. Free tier limitations: proposals are available but the builder has reduced formatting options.

**H2: "Tips" (~150 words):**
- Keep proposals tightly scoped — vague proposals lead to scope creep and contract disputes
- Include a kill fee clause reference so the client knows cancellation has a cost (see [contracts guide](/blog/how-to-create-contracts-payshield))
- Use case study references to demonstrate relevant past work
- For the full platform overview, see [How to Use PayShield](/blog/how-to-use-payshield)

- [ ] **Step 3: Review internal links**

Verify these links are present:
- `/blog/how-to-use-payshield` (hub)
- `/blog/how-to-create-contracts-payshield` (spoke 2)
- `/blog/how-to-manage-projects-payshield` (spoke 3)

- [ ] **Step 4: Commit**

```bash
git add content/blog/how-to-create-proposals-payshield.md
git commit -m "content: add spoke 4 — freelance proposals tutorial"
```

---

## Task 6: Write Hub Article

Write last so all spoke links are verified to exist.

**Files:**
- Create: `content/blog/how-to-use-payshield.md`

- [ ] **Step 1: Create the file with frontmatter**

```yaml
---
title: "How to Use PayShield — The Complete Freelancer's Guide"
seoTitle: "How to Use PayShield: Freelancer's Guide (2026)"
description: "Step-by-step overview of PayShield: signup, invoicing, contracts, proposals, projects, and the 5-stage escalation engine. Everything you need to get started."
publishedAt: "2026-04-12"
author: "Damian Diaz"
tags: ["payshield", "tutorial", "freelance-tools"]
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
---
```

- [ ] **Step 2: Write the article body (~1,500-2,000 words)**

Sections in order:

**Opening paragraph (~150 words):** PayShield replaces the stack of tools freelancers duct-tape together — one for invoices, one for contracts, one for proposals, one for project tracking, one for client communication — with a single workspace. This guide is the starting point: whether you just signed up or you're evaluating the platform, it walks you through the full workflow and links to deep dives on each feature.

**H2: "The PayShield workflow" (~300 words):** The core concept in one sentence: **Proposal → Contract → Project → Invoice → Escalation.** Each step flows into the next automatically. When a client accepts a proposal, PayShield creates the contract and project. When a milestone is complete, you create an invoice linked to it. When the invoice goes overdue, the escalation engine takes over.

Include a brief Free vs Pro comparison table:

| | Free | Pro ($19/mo) |
|---|---|---|
| Invoices | 3/month | Unlimited |
| Contracts | 1/month | Unlimited |
| Projects | 1 active | Unlimited |
| Milestones | 3 per project | Unlimited |
| Escalation | 1-stage reminder | 5-stage engine |
| Proposals | Limited builder | Full builder + auto-flow |
| E-signatures | — | DocuSign + Dropbox Sign |
| AI features | — | Contract summaries + demand letters |

**H2: "Signup and onboarding" (~250 words):** The 5-step onboarding flow:
1. Accept terms of service
2. Set up your profile (business name, display name, timezone)
3. Choose your service type (software dev, design, consulting, etc.) and pricing model (hourly, fixed, mixed)
4. Add your first client (name and email)
5. Done — you land on the dashboard

The dashboard shows: outstanding invoices, overdue amount, paid this month, hours tracked this week, plus an activity feed and overdue invoice list.

**H2: "Invoicing" (~120 words):** Create invoices with line items, taxes, and payment terms. Track when clients view them. Link invoices to milestones so clients know what they're paying for. When an invoice goes overdue, automatic reminders kick in. **[Full invoicing guide →](/blog/how-to-create-send-invoices-payshield)**

**H2: "Contracts" (~120 words):** Draft contracts with a clause library (kill fee, revision cap, IP transfer, NDA, scope lock). Get AI plain-language summaries. Send for e-signature via DocuSign or Dropbox Sign. The late-fee terms you set here are what the escalation engine enforces later. **[Full contracts guide →](/blog/how-to-create-contracts-payshield)**

**H2: "Projects and client portal" (~120 words):** Break work into milestones with deadlines and deliverable files. Share a token-based client portal — no login required. Clients approve milestones and request revisions directly. Track time and expenses per project. **[Full projects guide →](/blog/how-to-manage-projects-payshield)**

**H2: "Proposals" (~120 words):** Build scoped proposals with pricing and timelines. When the client accepts, PayShield auto-creates the contract and project — zero re-typing. Save proposals as reusable templates. **[Full proposals guide →](/blog/how-to-create-proposals-payshield)**

**H2: "The escalation engine" (~120 words):** PayShield's core differentiator. Five stages of automatic escalation: friendly nudge → firm reminder → final warning → late fee notice with AI demand letter → formal demand. Fires automatically when an invoice goes overdue. You can pause, skip ahead, or override at any point. Plus free tools anyone can use: [demand letter generator](/tools/demand-letter) and [late-fee calculator](/tools/late-fee-calculator). **[Full escalation guide →](/blog/how-to-automate-payment-reminders-payshield)**

**H2: "Where to start" (~100 words):** Start with an invoice. It's the simplest action and the one that gets you paid. Once that's flowing, set up a contract template for your next project. When you're ready for the full workflow, build a proposal and watch the auto-flow create everything downstream. For freelancers who landed here from search: try the [free demand letter generator](/tools/demand-letter) or [late-fee calculator](/tools/late-fee-calculator) — no signup required.

- [ ] **Step 3: Review internal links**

Verify ALL spoke links are present:
- `/blog/how-to-create-send-invoices-payshield` (spoke 1)
- `/blog/how-to-create-contracts-payshield` (spoke 2)
- `/blog/how-to-manage-projects-payshield` (spoke 3)
- `/blog/how-to-create-proposals-payshield` (spoke 4)
- `/blog/how-to-automate-payment-reminders-payshield` (spoke 5)
- `/tools/demand-letter` (free tool)
- `/tools/late-fee-calculator` (free tool)
- `/blog/client-wont-pay-escalation-playbook` (existing — optional)
- `/blog/freelance-contract-template` (existing — optional)

- [ ] **Step 4: Commit**

```bash
git add content/blog/how-to-use-payshield.md
git commit -m "content: add hub article — how to use PayShield complete guide"
```

---

## Task 7: Verify All 6 Articles

- [ ] **Step 1: Build and check for errors**

```bash
pnpm build
```

Expected: all 6 new blog pages generate without errors. Check for frontmatter parse errors or missing required fields.

- [ ] **Step 2: Verify sitemap includes all 6 URLs**

```bash
curl -s http://localhost:3000/sitemap.xml | grep "how-to"
```

Expected output should include all 6 slugs:
- `/blog/how-to-use-payshield`
- `/blog/how-to-automate-payment-reminders-payshield`
- `/blog/how-to-create-send-invoices-payshield`
- `/blog/how-to-create-contracts-payshield`
- `/blog/how-to-manage-projects-payshield`
- `/blog/how-to-create-proposals-payshield`

- [ ] **Step 3: Spot-check internal links**

```bash
grep -r "/blog/how-to-" content/blog/how-to-*.md | grep -c "/blog/how-to-"
```

Expected: at least 15 cross-links total across all 6 files (hub has 5 spoke links, each spoke has 2-3 links to hub + other spokes).

- [ ] **Step 4: Verify no broken internal links**

For each internal link found in step 3, confirm the target file exists:

```bash
for slug in how-to-use-payshield how-to-automate-payment-reminders-payshield how-to-create-send-invoices-payshield how-to-create-contracts-payshield how-to-manage-projects-payshield how-to-create-proposals-payshield; do
  if [ -f "content/blog/${slug}.md" ]; then echo "OK: ${slug}"; else echo "MISSING: ${slug}"; fi
done
```

Expected: all 6 show "OK".

- [ ] **Step 5: Verify frontmatter has all required fields**

```bash
for f in content/blog/how-to-*.md; do
  echo "=== $(basename $f) ==="
  head -30 "$f" | grep -E "^(title|description|publishedAt|author|howTo):"
done
```

Expected: every file has title, description, publishedAt, author, and howTo.

- [ ] **Step 6: Commit verification pass (if any fixes were needed)**

```bash
git add content/blog/how-to-*.md
git commit -m "fix: correct internal links and frontmatter in blog series"
```

Only run this step if fixes were made. If everything passed, skip.
