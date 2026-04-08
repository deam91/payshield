# Freelancer Platform: MVP Feature Breakdown (No Payments)

**Date:** 2026-04-03 (updated with competitive gap analysis) **Business
structure:** Autónomo (Spain) **Revenue model:** Pure SaaS subscription - no
payment processing, no escrow, no transaction fees **Legal complexity:** Low -
standard B2B SaaS obligations only

---

## Why No Payments?

Removing payment handling eliminates:

- PSD2 licensing requirements (Banco de España)
- Need to incorporate SL for liability protection
- DAC7 seller reporting obligations
- Escrow/fund custody regulations
- Payment dispute liability

The platform becomes a **productivity and matching tool**, not a financial
intermediary. Same legal complexity as Notion or Calendly.

---

## Platform Vision

A "Shopify for freelancers" - everything a freelancer needs to run their
business except the actual bank account. Find clients, manage projects, build
reputation, grow skills - all in one place.

**Core value proposition:** Recover the 35% of time freelancers lose to
non-billable admin (DemandSage) and escape the Upwork/Fiverr race-to-the-bottom
by building reputation around outcomes, not star ratings.

### What We Beat and Why

Based on competitive research (Bonsai, HoneyBook, Upwork, Fiverr, Plutio,
ClickUp):

| Competitor Gap                   | What They Do Wrong                                                                              | Our Solution                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Proposal → project handoff       | Manual re-entry: 15-30 min per new client (HoneyBook/Bonsai)                                    | Auto-flow: proposal approved → contract generates → project creates → milestones populate  |
| Time → invoice disconnect        | Export CSV from Toggl, manually rebuild in FreshBooks weekly                                    | Timer auto-tags to project, invoice auto-generates from time + milestone data              |
| Post-contract project management | "After the contract is signed, HoneyBook stops being useful" (Zendo)                            | Full milestone system with deliverables, client approval, change orders, activity feed     |
| Marketplace fees                 | Fiverr: 20%, Upwork: 10% + paid connects                                                        | €19/mo flat, zero transaction fees                                                         |
| Quality matching                 | 23 generic bids, none read the brief (Medium)                                                   | AI problem-solution matching → 3-5 curated results with explanations                       |
| White-label branding             | HoneyBook forces its branding on ALL client documents. Bonsai locks client portal behind $39/mo | Freelancer's brand first. No platform branding on documents. Client portal on Pro (€19/mo) |

---

## MVP Phase 1: Profile & Projects (Months 1-2)

The minimum to prove value: a freelancer creates a profile, gets matched with a
client, and manages the project through the full lifecycle - proposal to
completion - without leaving the platform.

### 1.1 Freelancer Profile & Portfolio

**Problem it solves:** Freelancers are invisible commodities on Upwork/Fiverr.
No way to prove impact. Star ratings are meaningless - per Bryn Taylor,
platforms "reward volume and recency, not quality."

**Features:**

- **Specialty stack definition** - not generic "web developer" but a structured
  tag system: `Next.js` + `Supabase` + `fintech` + `GDPR compliance`
- **Outcome-based portfolio** - each case study has: problem, solution, result
  (with metrics if available)
  - "Redesigned checkout flow → 34% conversion increase"
  - "Built API integration → reduced manual data entry by 12 hrs/week"
- **"Proof of work" cards** - auto-generated shareable cards from completed
  projects (client-verified)
  - Visual card with: project type, outcome metric, client industry, freelancer
    name
  - Shareable link + embed code for personal website
  - Optional client testimonial quote
  - OG image meta tags for rich social media previews
- **Public profile link** - `platform.com/damian` - shareable anywhere,
  embeddable on personal site
  - SEO-optimized: ranks for "Next.js fintech developer Madrid"
  - No platform branding forced on the page (competitor gap: HoneyBook brands
    everything)
- **Availability status** - open to work / booked until [date] / not available
- **Rate range** (optional) - freelancer chooses whether to display
- **Languages spoken** - important for international matching
- **Timezone** - auto-detected, displayed to clients

**Data model:**

```
User
├── Profile (name, bio, photo, timezone, languages)
├── SpecialtyStack[] (tags with categories: tech, industry, service-type)
├── CaseStudy[] (title, problem, solution, result, metrics, client_verification)
├── ProofOfWorkCard[] (generated from completed projects)
├── Availability (status, available_date, rate_range)
└── Settings (visibility, notifications, profile_url_slug)
```

### 1.2 Client Profiles & Project Posting

**Problem it solves:** Clients post vague job titles. Freelancers waste time on
bad-fit proposals. Per Medium (Delton Rhodes): "Within a day, users had 23
generic bids, but not a single one seemed to have read their actual Brief."

**Features:**

- **Problem-first project posting** - clients describe their problem, not the
  skill they think they need
  - Guided form: "What's broken?" → "What does success look like?" → "Budget
    range" → "Timeline"
  - AI suggests relevant specialty tags based on the problem description
  - Anti-spam: no open bidding. Only matched freelancers can respond.
- **Project visibility controls** - public (all freelancers can see) or
  invite-only (matched freelancers only)
- **Client profile** - company name, industry, size, past projects on platform
- **Client score** (visible after first project) - communication, scope clarity,
  revision reasonableness
- **Project history** - how many projects completed, average rating given
- **Brief quality indicator** - AI flags vague briefs and suggests improvements
  before posting ("Your success criteria is unclear - add measurable outcomes
  for better freelancer matches")

**Data model:**

```
Client
├── Profile (company_name, industry, size, website)
├── Project[] (title, problem, success_criteria, budget_range, timeline, status, brief_quality_score)
├── ClientScore (communication, scope_clarity, revision_reasonableness)
└── Settings (visibility, notifications)
```

### 1.3 AI Matching Engine

**Problem it solves:** Upwork shows 500 results sorted by recency. Per
MarkerHire: "Unless you choose Upwork's Enterprise plan, you'll have to spend a
lot of time posting jobs and screening candidates." No platform offers quality
matching to SMB clients.

**Features:**

- Client posts a problem → AI analyzes the problem description
- AI matches against freelancer specialty stacks + past case study outcomes
- **Match score** with explanation: "92% match - this freelancer has 3 case
  studies in fintech checkout optimization"
- Client sees **curated shortlist** (3-5 freelancers, not 500)
- Freelancer sees **match notification** with relevance explanation
- Freelancers can set **match preferences**: industries, project sizes, minimum
  budget, preferred timezones
- **No spam proposals** - only matched freelancers can respond to a project.
  Eliminates the "23 generic bids" problem entirely.

**AI implementation - RAG with Supabase pgvector:**

Supabase ships with **pgvector pre-installed** - vector embeddings live in the
same Postgres database as all other platform data. No Pinecone, no Weaviate, no
extra infrastructure. Row-level security (RLS) applies to vector columns too, so
multi-tenant isolation is automatic.

**How the matching pipeline works (RAG):**

```
1. EMBED (on profile/project create or update)
   ┌──────────────────────┐
   │ Freelancer saves      │──→ Embedding model (text-embedding-3-small) ──→ specialty_embedding vector(1536)
   │ profile + case studies│                                                  stored in Supabase
   └──────────────────────┘

2. RETRIEVE (on new project post)
   ┌──────────────────────┐
   │ Client posts project  │──→ Embed problem description ──→ Cosine similarity search against
   │ "Need fintech checkout│     problem_embedding              freelancer specialty_embeddings
   │  redesign with A/B    │                                    + case study outcome_embeddings
   │  testing expertise"   │
   └──────────────────────┘
         │
         ▼
   Top 10 candidates by vector similarity (semantic, not keyword)
         │
         ▼
3. AUGMENT + GENERATE (Claude API)
   ┌──────────────────────┐
   │ For each candidate:   │──→ Claude receives: project description + freelancer profile +
   │ Load full profile,    │     case studies + match preferences + boost signals
   │ case studies, prefs   │
   └──────────────────────┘──→ Claude generates: match_score (0-100) + match_reasons[]
                                "92% match - 3 fintech case studies, checkout optimization
                                 increased conversion 34% for similar client"
```

This is RAG: **R**etrieve (vector search narrows 10,000 freelancers to 10
candidates) → **A**ugment (load full context for each candidate) → **G**enerate
(Claude produces scored explanations). The vector search is the fast filter; the
LLM is the quality judge.

**Why Supabase pgvector (not a separate vector DB):**

- **Zero extra infrastructure** - pgvector is a Postgres extension, already
  included in Supabase
- **Single source of truth** - embeddings sit next to profiles, case studies,
  and availability in the same DB
- **Hybrid queries in one call** - combine vector similarity with SQL WHERE
  filters (timezone, budget, availability) in a single query. No round-trips
  between services.
- **HNSW indexes** - self-updating, no manual rebuilds as freelancers join.
  Production-ready performance.
- **RLS on vectors** - same row-level security policies apply, multi-tenant by
  default
- **Transactional consistency** - when a freelancer updates their profile, the
  embedding updates in the same transaction

**Hybrid search - the key advantage:**

Pure vector search finds semantic matches, but freelancers have hard constraints
(minimum budget, timezone, availability). Supabase lets you combine both in one
query:

```sql
-- Find top 5 matching freelancers for a project
SELECT
  f.id,
  f.display_name,
  f.specialty_stack,
  f.hourly_rate,
  1 - (f.specialty_embedding <=> p.problem_embedding) AS similarity
FROM freelancers f, projects p
WHERE p.id = $1                                    -- target project
  AND f.is_available = true                        -- hard filter: available
  AND f.timezone_offset BETWEEN -2 AND 2           -- hard filter: ±2h of client
  AND f.min_budget <= p.budget                     -- hard filter: budget range
  AND (f.specialty_embedding <=> p.problem_embedding) < 0.4  -- similarity threshold
ORDER BY similarity DESC
LIMIT 10;
```

This returns the 10 most semantically similar freelancers who also pass all hard
filters - in a single indexed query. These candidates then go to Claude for
detailed scoring and explanation generation.

**Boost signals (post-retrieval, fed to Claude):**

- Verified outcomes in similar domain (strongest signal)
- Availability and response time history
- Timezone overlap with client
- Client score of the poster (high-score clients see better freelancers)
- Anti-gaming: match score is based on verified outcomes, not self-reported
  skills

**Transparency:** Always show WHY a match was made - EU AI Act compliance
requires explanations for automated decisions affecting individuals.

**Embedding strategy:**

- Model: `text-embedding-3-small` (1536 dimensions, good quality/cost balance)
- Re-embed on profile update, new case study, or specialty stack change
- Case studies get their own embeddings - a freelancer with 5 diverse case
  studies gets matched on the most relevant one, not an average
- Use Supabase Edge Functions or a background job (pg_cron) to keep embeddings
  fresh

**Data models:**

```
FreelancerProfile (add vector columns)
├── ...existing fields...
├── specialty_embedding vector(1536)     -- embedded from: specialty_stack + bio + service descriptions
└── embedding_updated_at

CaseStudy (add vector column)
├── ...existing fields...
├── outcome_embedding vector(1536)       -- embedded from: problem + solution + result + metrics
└── embedding_updated_at

Project (add vector column)
├── ...existing fields...
├── problem_embedding vector(1536)       -- embedded from: title + description + required skills
└── embedding_updated_at

Match
├── project_id
├── freelancer_id
├── vector_similarity (raw cosine similarity from pgvector)
├── match_score (0-100, refined by Claude after augmentation)
├── match_reasons[] ("3 fintech case studies", "available immediately", "same timezone")
├── matched_case_studies[] (which specific case studies triggered the match)
├── status (pending, viewed, accepted, declined)
└── created_at
```

### 1.4 Proposal Builder (Moved from Phase 3 → Phase 1)

**Problem it solves:** Freelancers rewrite proposals from scratch for every
project. In Bonsai, "proposals and projects are separate - when a proposal is
approved, you manually create the project and rebuild your task list." 15-30 min
wasted per client.

**Why moved to Phase 1:** The proposal is the entry point of the auto-flow
pipeline. Without it, the proposal → contract → project handoff - our #1
differentiator - doesn't exist.

**Features:**

- **Template-based:** Freelancer creates 2-3 proposal templates for their
  service types
- **Auto-populated:** AI fills in project-specific details from the project
  posting
- **Portfolio integration:** Auto-suggests relevant case studies to include
  based on project match
- **Pricing section:** Structured breakdown (not just a total number)
  - Milestone-based pricing table
  - Optional: value-based framing ("This project should increase your conversion
    by X%, based on my past results")
- **One-click send** - proposal goes to client with attached portfolio pieces
- **Proposal analytics** - viewed, time spent reading, accepted/declined
- **THE KEY FEATURE - Auto-flow on acceptance:**
  - Client approves proposal → contract auto-generates from proposal scope +
    pricing
  - Milestones from proposal become contract milestones
  - Deliverables, timelines, revision limits all carry forward
  - Zero re-entry. Zero copy-paste. This is what no other tool does.

**Data model:**

```
Proposal
├── project_id, freelancer_id
├── template_id (base template used)
├── sections[] (intro, scope, milestones, pricing, case_studies, timeline)
├── milestone_draft[] (description, deliverable, due_date, amount) → flows to Contract
├── case_study_refs[] (linked CaseStudy IDs)
├── status (draft, sent, viewed, accepted, declined, expired)
├── analytics (viewed_at, time_spent_seconds, accepted_at)
├── auto_generated_contract_id (created on acceptance)
└── pdf_url (freelancer-branded, no platform branding)
```

### 1.5 Smart Contract Builder

**Problem it solves:** @dev_with_alex - "contracts are usually a pain." Most
freelancers use no contract or bad templates.

**Features:**

- **Auto-generated from accepted proposal** - THE primary flow. Scope,
  milestones, pricing, and timeline pre-populated. Freelancer reviews and
  customizes, not starts from scratch.
- **Wizard-style builder** (for contracts not originating from proposals):
  1. Service type (dev, design, copywriting, consulting, marketing)
  2. Deliverables (structured list with descriptions)
  3. Milestones with due dates
  4. Payment terms (amount per milestone, payment method - handled OUTSIDE
     platform)
  5. Revision limits (e.g., 2 rounds included, additional at $X/hr)
  6. IP transfer terms (on final payment, on delivery, retained by freelancer)
  7. Cancellation/kill fee terms
  8. Confidentiality (NDA clause toggle)
- **5 pre-built templates** by service type - freelancer customizes, not starts
  from scratch
- **Plain-language summary** - AI auto-generated alongside legal text so client
  understands what they're signing
- **Clause library** - pre-built clauses with "why this matters" tooltips
  - Kill fee (protects against client ghosting)
  - Late payment penalty (incentivizes timely payment)
  - Scope lock (prevents "can you also just...")
  - IP transfer on final payment (your biggest leverage)
  - Revision cap (prevents infinite feedback loops)
- **Freelancer presets** - save preferred clause combinations, reuse across
  projects
- **E-signature** - built in, timestamped, audit trail
- **PDF export** - freelancer-branded (no platform logo), for records and
  sharing outside platform
- **Jurisdiction-aware** - auto-includes relevant local requirements based on
  freelancer + client locations
- **THE KEY FEATURE - Auto-flow on signing:**
  - Contract signed → project auto-creates
  - Milestones from contract become project milestones with status tracking
  - Due dates populate the dashboard and calendar
  - Zero re-entry. The same data flows from proposal → contract → project.

**Important legal note:** The contract is between freelancer and client. The
platform provides the tool, not the legal advice. Disclaimer on every contract.

**Data model:**

```
Contract
├── project_id
├── freelancer_id, client_id
├── proposal_id (if originated from proposal - enables the auto-flow)
├── template_id (base template used)
├── clauses[] (selected clauses with parameters)
├── milestones[] (description, deliverable, due_date, amount) → flows to Milestone entities on signing
├── revision_limit, kill_fee_percentage, ip_transfer_terms
├── plain_language_summary (AI-generated)
├── signatures[] (user_id, signed_at, ip_address)
├── status (draft, sent, signed, active, completed, cancelled)
├── versions[] (audit trail of changes)
└── pdf_url (freelancer-branded)
```

### 1.6 Milestone-Based Project Management

**Problem it solves:** In every "all-in-one" tool, project management dies after
the contract is signed. Per Zendo: "After the contract is signed, HoneyBook
stops being useful." Bonsai has no Kanban, no Gantt, no client portal on the
cheap plan. Freelancers end up in Trello + Toggl + spreadsheets.

**Features:**

- **Milestones auto-populated from signed contract** - not manually recreated
- Each milestone: description, deliverable, due date, payment amount (for
  reference - payment happens outside platform)
- **Status flow:** Not Started → In Progress → Delivered → Under Review →
  Approved / Revision Requested
- **Deliverable uploads** - attach files to milestones (designs, code repos,
  documents)
  - File preview inline (images, PDFs)
  - Version history on deliverables (v1, v2, v3)
- **Change order system:**
  - Any addition to scope triggers a formal change order
  - Freelancer specifies: what's added, additional cost, timeline impact
  - Client must approve change order before work begins
  - Change orders become new milestones attached to original contract
  - **Scope creep counter** - visible on dashboard: "3 change orders on this
    project (+$2,400, +2 weeks)"
- **Client approval flow:**
  - Client receives notification when milestone is delivered
  - Can approve or request revision (within contract revision limits)
  - Revision requests must be specific (structured feedback form, not vague "I
    don't like it")
  - If client doesn't respond in 72 hours → auto-reminder
  - After 7 days no response → milestone marked as "pending client action"
    (visible in client score)
  - **Revision limit enforcement:** When revisions hit the contract cap, system
    flags it and suggests a change order for additional rounds
- **Activity feed** - chronological log of all project events (deliveries,
  approvals, messages, change orders)
- **Client portal view** - client logs in to see: project status, deliverables,
  pending approvals, timeline
  - Clean, professional interface - NO platform branding (competitor gap: Bonsai
    locks this behind $39/mo)
  - Available on ALL plans including free tier

**Data model:**

```
Milestone
├── contract_id
├── title, description
├── deliverable_description
├── due_date, amount (reference only - no payment processing)
├── status (not_started, in_progress, delivered, under_review, approved, revision_requested)
├── deliverable_files[] (url, filename, uploaded_at, version)
├── change_orders[] (description, additional_amount, timeline_impact, status, approved_at)
├── revision_count (tracked against contract limit)
├── revision_requests[] (feedback_text, requested_at, structured_fields)
└── activity_log[] (event_type, user_id, timestamp, details)
```

---

## MVP Phase 2: Efficiency & Retention (Months 2-4)

Make freelancers stay by saving them hours every week. Focus: eliminate the
weekly data transcription ritual.

### 2.1 Unified Dashboard

**Problem it solves:** Context-switching between 5-10 tools kills productivity.
Per DemandSage, 35% of freelancer time is non-billable.

**Features:**

- **At-a-glance view:**
  - Active projects with status + next action required
  - Upcoming deadlines (this week, next week) - auto-populated from contract
    milestones
  - Milestones awaiting client approval (aging indicator: "Client X hasn't
    responded in 4 days")
  - Time tracked today/this week
  - Upcoming meetings
  - **Profitability snapshot:** effective hourly rate per project/client
- **Quick actions:** Start timer, deliver milestone, send update, create change
  order
- **Action required badges:** Red dot on projects that need attention (overdue
  milestone, pending approval, approaching deadline)
- **Client view (separate dashboard):**
  - Active projects with freelancer, status, next milestone
  - Milestones awaiting their approval (with deadline pressure indicator)
  - Project history
  - Clean, professional - no platform branding

### 2.2 Time Tracking → Invoice Pipeline

**Problem it solves:** Per Hoan Marketing: "Tracked hours don't flow into
invoices, so freelancers billing hourly still export time from Toggl or Harvest
and manually rebuild invoice entries each billing cycle." Per ClickUp review:
"Time tracking comes on all plans, but with no invoicing at any price, tracked
hours still need to move to a separate billing tool."

**THIS IS THE #2 DIFFERENTIATOR (after the auto-flow pipeline).**

**Features:**

- **Per-project timer** - one-click start/stop from dashboard or project view
- **Manual time entry** - for offline work
- **Auto-tagging** - time auto-assigned to the project you're viewing
- **Weekly timesheet view** - by project/client
- **Profitability insights:**
  - Hours per project vs. contract value = effective hourly rate
  - "Client A: €85/hr effective | Client B: €22/hr effective" - know where your
    time goes
  - Trend over time: "Your effective rate dropped 15% this month - scope creep
    on Project X"
- **THE KEY FEATURE - Invoice document generation:**
  - Timer data + milestone data → auto-generated invoice document (PDF)
  - For hourly projects: line items auto-populated from time entries (date,
    hours, description, rate)
  - For fixed-price projects: line items from milestones (milestone name,
    amount, status)
  - Freelancer-branded PDF (their logo, their business details, no platform
    branding)
  - Client info auto-populated from client profile
  - **We don't process the payment** - we generate the document. Freelancer
    sends it via email or their existing payment method.
  - Export options: PDF, CSV, copy-paste into FreshBooks/Wave/QuickBooks
  - **This alone replaces the 30-60 min/week data transcription ritual**

**Data model:**

```
TimeEntry
├── user_id, project_id, milestone_id (optional)
├── start_time, end_time (or manual duration)
├── description (optional)
├── source (timer, manual)
├── billable (boolean)
└── invoice_document_id (linked when included in a generated invoice)

InvoiceDocument
├── freelancer_id, client_id, project_id
├── line_items[] (description, quantity, rate, amount - from time entries or milestones)
├── subtotal, tax_rate, tax_amount, total
├── freelancer_branding (logo_url, business_name, address, tax_id)
├── client_details (auto-populated from client profile)
├── status (draft, finalized, sent_externally)
├── pdf_url
└── created_at
```

### 2.3 Integrated Scheduling

**Problem it solves:** 47% say scheduling back-and-forth is their #1 admin
frustration (DemandSage). 6.2 hours/week lost.

**Features:**

- **Booking link on freelancer profile** - clients self-schedule
- **Calendar sync** - Google Calendar, Outlook (two-way)
- **Availability rules** - working hours, buffer between meetings, max
  meetings/day
- **Meeting types** - discovery call (30 min), project kickoff (60 min), weekly
  check-in (15 min)
- **Auto-reminders** - 24hr and 1hr before, for both parties
- **Self-serve reschedule/cancel** - client can move without emailing
- **Meeting notes** - attach notes to meetings, linked to project. AI can
  summarize if transcript provided.

### 2.4 Client Scoring (Reverse Marketplace)

**Problem it solves:** @Zimbilazim - power asymmetry. Freelancers can't see bad
clients coming. No platform lets freelancers rate clients.

**Features:**

- After project completion, freelancer rates client on:
  - **Communication quality** (1-5) - responsive, clear, respectful
  - **Scope clarity** (1-5) - knew what they wanted, minimal scope creep
  - **Revision reasonableness** (1-5) - feedback was actionable, within contract
    limits
  - **Overall experience** (1-5)
- Optional written review (visible to other freelancers)
- **Aggregate score** visible on client profile
- Freelancers can **filter projects by minimum client score**
- Client can see their own scores and improvement tips
- Scores only visible after 2+ completed projects (prevents gaming)
- **Auto-generated signals from platform data:**
  - Average time to approve milestones (calculated from project data)
  - Change order frequency (scope creep indicator)
  - Revision request ratio vs. contract revision limits

**Note:** No payment speed score since we're not handling payments. Freelancers
can mention payment behavior in written reviews.

**Data model:**

```
ClientReview
├── project_id, freelancer_id, client_id
├── communication_score, scope_clarity_score, revision_score, overall_score
├── written_review (optional)
├── created_at
├── visible (boolean - hidden until client has 2+ reviews)
└── auto_signals (avg_approval_days, change_order_count, revision_ratio)
```

### 2.5 AI Admin Assistant

**Problem it solves:** 84% of freelancers use AI tools (FreelancerMap), but
switching between ChatGPT and their project context loses information.

**Features:**

- **Context-aware** - the AI knows your projects, contracts, milestones, time
  data, client history
- **Actions:**
  - "Draft a response to this client message" → uses project context + contract
    terms
  - "Generate this week's project update for Client X" → pulls from milestone
    status + time logs
  - "Write a proposal for this project posting" → uses your portfolio +
    specialty stack + project brief
  - "Summarize what I worked on this week" → from time entries
  - "Which project needs my attention most?" → deadline proximity + client
    responsiveness
  - "Generate an invoice for Client X for March" → pulls time entries +
    milestones → invoice document
  - "How much scope creep has happened on Project Y?" → analyzes change orders
    vs. original contract
- **AI transparency label** - all AI-generated content is clearly marked (EU AI
  Act compliance)
- **Human-in-the-loop** - AI drafts, freelancer edits and sends. Never
  auto-sends.

### 2.6 In-Platform Messaging

**Problem it solves:** Project communication scattered across email, Slack,
WhatsApp. No searchable history tied to the project.

**Why moved to Phase 2 from Phase 3:** Communication is essential for the client
approval flow in milestone management. Without it, clients get email
notifications but reply via email, and the conversation fragments.

**Features:**

- **Per-project message threads** - all communication in context
- **@mentions** in project activity feed
- **File sharing** within threads (linked to project storage)
- **Email notifications** with smart batching (daily digest option, not one
  email per event)
- **Email reply support** - client can reply to notification email, message
  appears in-platform
- **All communication logged** - searchable project history, useful for disputes
- **Push notifications** (web + mobile PWA) for urgent items:
  - Milestone approved / revision requested
  - New match
  - Client message
  - Deadline approaching (48hr, 24hr)

---

## MVP Phase 3: Growth & Network (Months 4-6)

Build the flywheel: more freelancers → better matching → more clients → more
freelancers.

### 3.1 Referral Network

**Problem it solves:** 56% of freelancers get work through networks (Freelancer
Kompass 2026, up from 30% in 2024), but there's no tool to formalize this.

**Features:**

- **Referral system:**
  - Freelancer refers client → both get 1 month free Pro
  - Freelancer refers freelancer → referrer gets 1 month free Pro when referee
    completes first project
  - Client refers client → both get 1 month free Pro
- **Overflow network:**
  - Too busy? Refer a project to a trusted peer on the platform
  - Original freelancer stays connected to the project (can monitor, step back
    in)
  - Builds a trust graph over time
- **Referral dashboard:** Track who you referred, status, rewards earned

### 3.2 Public Marketplace & Discovery

**Problem it solves:** Freelancers need to be found outside the platform.
Clients need to browse without signing up first.

**Features:**

- **Public directory** - browse freelancers by specialty, industry, availability
- **SEO-optimized profiles** - `platform.com/damian` ranks for "Next.js fintech
  developer Madrid"
- **Featured freelancers** - algorithm highlights high-performing freelancers
  (based on outcome metrics, not payment to platform)
- **Client project board** - public projects visible to all freelancers (opt-in
  by client)
- **Search with filters:** specialty tags, availability, timezone, rate range,
  client score minimum, language
- **No login wall for browsing** - clients can see profiles and case studies
  without signing up. Sign up required to post project or contact.

### 3.3 Data Export & Portability

**Problem it solves:** HoneyBook users report difficulty exporting client data -
creating lock-in. Upwork/Fiverr own your client relationships.

**Features:**

- **Full data export** at any time: profiles, projects, contracts, time entries,
  invoices, messages
- **Formats:** JSON (complete), CSV (tabular data), PDF (contracts, invoices)
- **No penalty for leaving** - this builds trust and reduces churn paradoxically
- **Your clients are YOUR clients** - contact info always visible, no platform
  intermediation

---

## MVP Phase 4: Community & Moat (Months 6-9)

The features that make freelancers never want to leave.

### 4.1 Community Forums

**Features:**

- **Niche-specific channels** - #frontend-dev, #ux-design, #copywriting,
  #consulting
- **Peer review threads** - "Review my portfolio" / "Feedback on this proposal"
- **Weekly wins thread** - auto-generated, share completed projects
- **Job leads channel** - freelancers share opportunities they can't take on
- Moderation: community-driven + AI-assisted flagging

### 4.2 Skill Verification & Badges

**Features:**

- **Practical skill tests** - not multiple choice, but real tasks
  - "Build this component in 30 minutes" (dev)
  - "Redesign this landing page section" (design)
  - "Write 3 headlines for this product" (copy)
- **Platform-issued badges** visible on profile and in search results
- **Auto-suggested tests** based on specialty stack gaps
- **Expiration:** Badges valid for 12 months, re-verify to maintain
- **Feeds into matching:** Verified skills boost match scores

### 4.3 Learning Paths

**Features:**

- **Market demand data from the platform:**
  - "Demand for Supabase skills increased 40% this quarter"
  - "Freelancers with AI integration skills earn 30% more on average"
- **Curated micro-courses** from top freelancers on the platform
- **Certification → badge → profile** pipeline
- **Skill gap analysis:** "Based on your specialty stack and the projects you're
  getting matched with, adding X would increase your match rate by Y%"

### 4.4 Mentorship Matching

**Features:**

- Experienced freelancers opt in as mentors
- **Structured 4-week sprints** with goals (not open-ended "coffee chats")
- Mentor earns a badge + visibility boost on the platform
- Optional paid mentorship (mentor sets rate, platform takes no cut)
- **Matching based on:** specialty overlap, experience gap, timezone, language

---

## Post-MVP: Year 2+ Features

### Payments Integration (When Ready to Incorporate SL)

- Stripe Connect for escrow and milestone-based payments
- Multi-currency wallet
- Auto-invoicing with payment processing (upgrade from document generation)
- Late payment enforcement (auto-fees from contract terms)
- Invoice factoring
- Requires: SL incorporation, PSD2 compliance via Stripe, DAC7 reporting

### AI Delivery Workspace

- Built-in AI tools for common tasks (copy, code, design iteration)
- Platform provides AI - no separate subscriptions needed
- "AI-assisted" transparency badge

### Dispute Resolution Engine

- Evidence submission by both parties
- AI-assisted advisory analysis (not binding - EU AI Act)
- Human mediator escalation
- Resolution linked to contract terms

### Value-Based Pricing Calculator

- "If this increases revenue by $X, your fee should be $Y"
- ROI framing in proposals
- Outcome-linked pricing tiers

### Accountability & Wellness

- Virtual co-working sessions with other freelancers
- Weekly goal check-ins with auto-matched accountability partner
- Burnout detection based on hours/patterns

### White-Label Client Portal

- Freelancer gets their own branded portal: `projects.damian.dev`
- Custom domain pointing to their project view
- Full white-label - platform completely invisible

### API & Integrations

- Zapier/Make integration for automating workflows
- Slack/Discord notifications
- GitHub/GitLab integration for dev milestones
- Figma integration for design deliverables
- QuickBooks/Xero export for bookkeeping

---

## Technical Stack

| Layer          | Technology                                          | Why                                                                 |
| -------------- | --------------------------------------------------- | ------------------------------------------------------------------- |
| Frontend       | Next.js 16 + React                                  | SSR, great DX, Vercel deployment                                    |
| Backend API    | Next.js API routes                                  | Unified codebase, serverless                                        |
| Database       | PostgreSQL via Supabase                             | Relational data, row-level security, real-time subscriptions, auth  |
| Auth           | Supabase Auth                                       | Built-in, role-based (freelancer/client), social login, magic links |
| File Storage   | Supabase Storage or Vercel Blob                     | Deliverables, contracts, portfolio assets                           |
| Real-time      | Supabase Realtime                                   | Project updates, messaging, notifications                           |
| AI             | Vercel AI SDK + Claude API                          | Matching, admin assistant, proposal generation, contract summaries  |
| Email          | Resend                                              | Transactional emails, notifications, digests                        |
| Calendar       | Google Calendar API                                 | Scheduling sync                                                     |
| Search         | Supabase full-text search (MVP) → Typesense (scale) | Freelancer/project discovery                                        |
| E-signatures   | DocuSeal (open source, self-hosted)                 | Contract signing, audit trail                                       |
| PDF Generation | @react-pdf/renderer or Puppeteer                    | Invoices, contracts, proposals - freelancer-branded                 |
| Deployment     | Vercel                                              | Preview deploys, CI/CD, edge network                                |
| Analytics      | PostHog (open source)                               | Product analytics, feature flags, session replay                    |
| Error tracking | Sentry                                              | Bug detection, performance monitoring                               |

**Why Supabase-heavy:** As a solo developer, minimizing the number of services
reduces operational burden. Supabase gives you database, auth, storage,
real-time, and edge functions in one platform. Move pieces out only when you hit
scale limits.

---

## Revenue Model (Pure SaaS)

### Freelancer Plans

| Plan         | Price  | Features                                                                                                                                                                     |
| ------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Free**     | €0/mo  | Profile, 2 active projects, basic contract templates, time tracking, client portal (no platform branding), invoice document generation (3/mo)                                |
| **Pro**      | €19/mo | Unlimited projects, AI assistant (50 queries/day), proposal builder with auto-flow, all contract clauses, scheduling link, unlimited invoices, analytics, freelancer presets |
| **Business** | €39/mo | Everything in Pro + priority matching, white-label client portal with custom domain (post-MVP), API access, team collaboration, advanced analytics                           |

### Client Plans

| Plan     | Price  | Features                                                                                                 |
| -------- | ------ | -------------------------------------------------------------------------------------------------------- |
| **Free** | €0/mo  | Post 1 project, browse freelancers, basic matching                                                       |
| **Pro**  | €49/mo | Unlimited projects, AI matching with curated shortlists, priority support, team access, brief quality AI |

### Additional Revenue (Post-MVP)

| Stream                    | Model                                                   |
| ------------------------- | ------------------------------------------------------- |
| Skill verification tests  | €5-15 per test attempt                                  |
| Featured profile boost    | €29/mo for priority in search results                   |
| Micro-courses marketplace | 15% platform commission                                 |
| Mentorship marketplace    | 0% commission (mentor keeps 100% - incentivizes supply) |

### Pricing Strategy

- **Free tier must be genuinely useful** - not a crippled demo. Includes client
  portal with no platform branding (this alone beats Bonsai's $39/mo plan).
  Freelancers build habits on free, then upgrade when they hit limits (3rd
  project, need AI, want auto-flow).
- **No transaction fees at any tier** - this is the #1 differentiator vs. Upwork
  (10-20%) and Fiverr (20%). A freelancer earning €5,000/mo on Fiverr pays
  €1,000/mo in fees. On this platform: €19.
- **Annual discount:** 2 months free on yearly plans.
- **White-label on Pro, not Business** - beat Bonsai by offering branding-free
  documents at half the price.

### Revenue Projections (Conservative)

| Milestone | Users                            | Paying (10%)                           | MRR     |
| --------- | -------------------------------- | -------------------------------------- | ------- |
| Month 6   | 500 freelancers, 100 clients     | 50 freelancers (€19), 10 clients (€49) | €1,440  |
| Month 12  | 2,000 freelancers, 400 clients   | 200 freelancers, 40 clients            | €5,760  |
| Month 18  | 5,000 freelancers, 1,000 clients | 500 freelancers, 100 clients           | €14,400 |

Break-even for a solo autónomo (€500/mo costs): ~35 paying freelancers.

---

## Key Differentiators vs. ALL Competitors

### vs. Marketplaces (Upwork, Fiverr, Freelancer.com)

| Feature               | Upwork/Fiverr                               | This Platform                                                         |
| --------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| Pricing model         | 10-20% commission per transaction           | Flat subscription, zero transaction fees                              |
| Matching              | Keyword search, 500 results, spam proposals | AI problem-solution matching → 3-5 curated results                    |
| Reputation            | Star ratings (meaningless)                  | Verified outcome metrics + proof-of-work cards                        |
| Client accountability | None                                        | Client scoring with auto-generated signals                            |
| Contracts             | Platform-imposed template                   | Built-in wizard with clause library + auto-flow from proposal         |
| Admin tools           | None                                        | Unified dashboard + AI assistant + time tracking + invoice generation |
| Off-platform penalty  | Banned if client contacts you directly      | No penalty - your clients are your clients                            |
| Data ownership        | Platform owns your client relationships     | Full export anytime. You own everything.                              |

### vs. All-in-One Tools (Bonsai, HoneyBook, Plutio)

| Feature                 | Bonsai/HoneyBook                                 | This Platform                                                     |
| ----------------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| Proposal → project flow | Manual re-entry (15-30 min per client)           | Auto-flow: proposal → contract → project → milestones             |
| Time → invoice          | Disconnected (export CSV, rebuild manually)      | Timer auto-feeds invoice document generation                      |
| Post-contract PM        | Basic checklists, no real project management     | Full milestone system with deliverables, approvals, change orders |
| Client portal           | Bonsai: $39/mo. HoneyBook: shows their branding. | Included free. No platform branding.                              |
| White-label documents   | HoneyBook: impossible. Bonsai: $39/mo plan.      | All documents freelancer-branded on all plans                     |
| Client scoring          | None                                             | Built-in reverse marketplace                                      |
| AI assistant            | None                                             | Context-aware across projects, contracts, time data               |
| Matching                | None (not a marketplace)                         | AI matching engine                                                |
| Pricing                 | $9-39/mo but core features paywalled             | €19/mo with everything. Free tier genuinely useful.               |

---

## The Auto-Flow Pipeline (Our #1 Differentiator)

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ PROPOSAL │───▶│ CONTRACT │───▶│ PROJECT  │───▶│  TIME    │───▶│ INVOICE  │
│          │    │          │    │          │    │ TRACKING │    │ DOCUMENT │
│ AI-      │    │ Auto-    │    │ Auto-    │    │          │    │          │
│ generated│    │ generated│    │ created  │    │ Auto-    │    │ Auto-    │
│ from     │    │ from     │    │ from     │    │ tagged   │    │ generated│
│ match    │    │ proposal │    │ contract │    │ to       │    │ from     │
│          │    │          │    │          │    │ project  │    │ time +   │
│          │    │          │    │          │    │          │    │ miles.   │
└──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘
     │               │               │               │               │
     ▼               ▼               ▼               ▼               ▼
  0 re-entry      0 re-entry      0 re-entry      0 re-entry      0 re-entry
```

**Every competitor breaks this chain.** Bonsai breaks it between proposal and
project. HoneyBook breaks it between contract and project. ClickUp breaks it
between time and invoice. Toggl breaks it between time and invoice. No tool
connects all five stages.

**This is the pitch:** "Stop rebuilding your project every time a client says
yes. One flow. Zero re-entry."

---

## Legal Compliance Checklist (Autónomo, No Payments)

| Requirement                                                                 | Deadline                    | Status |
| --------------------------------------------------------------------------- | --------------------------- | ------ |
| GDPR: Privacy Policy + Cookie Consent                                       | Before launch               |        |
| GDPR: DPAs with processors (Supabase, Vercel, Resend, PostHog)              | Before launch               |        |
| GDPR: User rights (access, delete, export) - built into Data Export feature | Before launch               |        |
| GDPR: DPIA                                                                  | Before launch               |        |
| LSSI-CE: Legal notice with NIF, address, contact                            | Before launch               |        |
| Terms of Service (Spanish + English)                                        | Before launch               |        |
| Verifactu-compliant invoicing for YOUR subscription invoices                | July 2026                   |        |
| EU AI Act: Label all AI features (matching, assistant, summaries)           | August 2026                 |        |
| EU AI Act: Human oversight on AI matching - show reasons, allow override    | August 2026                 |        |
| DSA: Single point of contact + content moderation policy                    | Before launch               |        |
| Consumer protection: 14-day withdrawal on subscriptions                     | Before launch               |        |
| Trademark registration (OEPM or EUIPO)                                      | Before launch (recommended) |        |

**Estimated legal setup cost: €500-1,000**

---

## Development Timeline (Solo Developer)

| Phase             | Months  | Deliverable                                                                                          | Key Metric                                                                        |
| ----------------- | ------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Phase 1**       | 1-2     | Profiles, project posting, proposal builder, contract builder (with auto-flow), milestone management | Can a freelancer go from match to completed project without leaving the platform? |
| **Phase 2**       | 2-4     | Dashboard, time tracking → invoice pipeline, scheduling, client scoring, AI assistant, messaging     | Does the freelancer save 5+ hours/week vs. their current tool stack?              |
| **Phase 3**       | 4-6     | Matching engine, referrals, public marketplace, data export                                          | Are freelancers getting clients they wouldn't have found otherwise?               |
| **Phase 4**       | 6-9     | Community, skill verification, learning paths, mentorship                                            | Are freelancers staying because of the community, not just the tools?             |
| **Beta launch**   | Month 3 | Phase 1 + early Phase 2 to 20-50 freelancers                                                         |                                                                                   |
| **Public launch** | Month 5 | Full Phase 1-3                                                                                       |                                                                                   |

**Beta strategy:** Launch Phase 1 to 20-50 freelancers from your network. The
auto-flow pipeline (proposal → contract → project) is the core hypothesis to
validate. If freelancers don't find this significantly better than Bonsai +
Trello, the platform doesn't have product-market fit. Test this FIRST, before
building the matching engine.

**Critical path:** The matching engine (Phase 3) needs a critical mass of
profiles to be useful. Build supply (freelancer profiles + case studies) during
Phase 1-2 beta, then launch matching when you have 200+ freelancers with
populated profiles.
