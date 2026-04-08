# Phase 1 Platform - Implementation Report

**Branch:** `feature/phase1-platform` **Date:** 2026-04-04

---

## Overview

Phase 1 transforms PayShield from a freelancer back-office tool into a full
freelancer platform. The implementation covers 7 major feature areas: freelancer
profiles, AI matching, proposals, smart contract builder refactor,
milestone-based project management, client portal, and upgrade page rewrite.

---

## What Was Built

### 1. Database Migration (`supabase/migrations/015_phase1_platform.sql`)

Single idempotent migration covering all Phase 1 DB work:

**New satellite tables (clean main table pattern):**

- `profile_details` - bio, timezone, languages, availability, rates, public
  profile slug
- `match_preferences` - industries, budget, project size, timezone preferences
- `profile_embeddings` - pgvector specialty embedding (1536-dim) for AI matching
- `contract_details` - plain_language_summary, clauses JSONB, milestones JSONB,
  versions

**New domain tables:**

- `specialty_stack` - tech/industry/service-type tags per freelancer
- `case_studies` - portfolio case studies with outcome embedding
- `proof_of_work_cards` - auto-generated shareable cards from completed projects
- `proposal_templates` - reusable proposal templates (Pro only)
- `proposals` - full proposal entity with auto-flow to contract
- `milestones` - milestone-based project tracking
- `change_orders` - scope change tracking
- `matches` - AI match results with score + reasons

**Extensions to existing tables:**

- `contracts` - `proposal_id` FK
- `projects` - `contract_id`, `portal_token`, `portal_enabled`,
  `problem_embedding`
- `clients` - `industry`, `company_size_range`, `website`, `brief_quality_score`

**Infrastructure:**

- `CREATE EXTENSION IF NOT EXISTS vector` (pgvector)
- HNSW indexes on all vector columns for fast cosine similarity
- RLS INSERT policies with inline `get_user_tier()` tier checks (no triggers)
- Private `deliverables` storage bucket with per-user path policies
- `create_contract_details()` trigger auto-seeds satellite row on contract
  insert
- Updated `handle_new_user()` to seed all satellite rows on signup
- Realtime publication for `proposals`, `milestones`, `matches`, `change_orders`

---

### 2. TypeScript Types (`src/types/index.ts`)

+235 lines. New types:

| Type                       | Purpose                         |
| -------------------------- | ------------------------------- |
| `ProfileDetails`           | Satellite table type            |
| `MatchPreferences`         | Match filter preferences        |
| `ProfileEmbeddings`        | Vector embedding satellite      |
| `SpecialtyStack`           | Specialty tag                   |
| `CaseStudy`                | Portfolio case study            |
| `ProofOfWorkCard`          | Shareable work card             |
| `ProposalTemplate`         | Reusable proposal template      |
| `ProposalMilestone`        | Milestone inside proposal JSONB |
| `ProposalStatus`           | Union type for proposal status  |
| `Proposal`                 | Full proposal entity            |
| `ContractClause`           | Structured clause in contract   |
| `ContractVersion`          | Audit trail entry               |
| `ContractDetails`          | Contract satellite type         |
| `MilestoneStatus`          | Union type for milestone status |
| `MilestoneDeliverableFile` | Deliverable file reference      |
| `MilestoneRevisionRequest` | Revision request entry          |
| `Milestone`                | Full milestone entity           |
| `ChangeOrderStatus`        | Union type                      |
| `ChangeOrder`              | Scope change entity             |
| `MatchStatus`              | Union type                      |
| `Match`                    | AI match result                 |

Extended: `Client` (+4 fields), `Project` (+3 fields)

---

### 3. Tier Limits (`src/lib/tier-limits.ts`)

10 new limit flags added to `LIMITS` (free/pro):

```
canCreateProposals, canUseClauseLibrary, canUseFreelancerPresets,
canUseAiSummary, canCreateProofOfWorkCards, canUseFullMatchPreferences,
maxCaseStudies (2/∞), maxSpecialtyTags (10/∞),
maxMilestonesPerProject (5/∞), maxChangeOrdersPerProject (2/∞)
```

9 new helper functions: `canCreateProposal`, `canCreateCaseStudy`,
`canAddSpecialtyTag`, `canCreateMilestone`, `canCreateChangeOrder`,
`canUseClauseLibrary`, `canUseAiSummary`, `canCreateProofOfWorkCard`,
`canUseFullMatchPreferences`

---

### 4. Upgrade Page (`src/app/(dashboard)/upgrade/page.tsx`)

Complete rewrite:

- EUR pricing: **€19/mo · €190/yr** (was $12.99/mo USD - stale)
- Corrected Free limits: 3 invoices/month, 1 contract/month, 3 projects
- Added Phase 1 feature rows: profiles, case studies, proposals, milestones,
  clause library, AI matching

---

### 5. Freelancer Profile

**API routes:**

- `GET /api/profile/[slug]` - public profile via admin client (bypasses RLS)
- `POST /api/profile/slug` - set/validate slug uniqueness
- `GET/POST /api/case-studies` - list + create
- `PATCH/DELETE /api/case-studies/[id]` - update + delete

**Components (`src/components/profile/`):**

- `availability-badge.tsx` - "Open to work" / "Booked until…" badge
- `case-study-card.tsx` - portfolio card display
- `case-study-form.tsx` - create/edit case study form
- `specialty-stack-editor.tsx` - tag input with category selector
- `profile-form.tsx` - bio, timezone, availability, rate, slug
- `profile-edit-client.tsx` - full edit page orchestrator

**Pages:**

- `src/app/(dashboard)/profile/page.tsx` - dashboard edit page
- `src/app/[slug]/page.tsx` - public profile page (no auth, SEO meta tags, no
  platform branding)
- `src/app/[slug]/loading.tsx` + `not-found.tsx`

Sidebar updated with "Profile" nav item.

---

### 6. Proposal Builder

**API routes:**

- `GET/POST /api/proposals` - list + create
- `GET/PATCH/DELETE /api/proposals/[id]`
- `POST /api/proposals/send` - send to client + set `sent_at`
- `POST /api/proposals/accept` - **auto-flow**: creates contract from proposal
  milestones + scope
- `POST /api/proposals/generate-pdf` - 501 stub (Phase 2)

**Components (`src/components/proposals/`):**

- `proposals-page-client.tsx` - list with status filter
- `proposal-form.tsx` - multi-section: client/project, intro, scope, milestones,
  case studies, timeline
- `proposal-milestone-editor.tsx` - repeatable milestone rows (reusable in
  contracts too)
- `proposal-detail-client.tsx` - detail view with analytics, send/accept actions
- `proposal-status-badge.tsx`

**Pages:**

- `src/app/(dashboard)/proposals/page.tsx`
- `src/app/(dashboard)/proposals/new/page.tsx`
- `src/app/(dashboard)/proposals/[id]/page.tsx`

Sidebar updated with "Proposals" nav item.

**Auto-flow (key feature):** `POST /api/proposals/accept` →

1. Creates `contracts` row from proposal title + client
2. Creates `contract_details` row with milestones JSONB + AI summary placeholder
3. Sets `proposals.auto_generated_contract_id` = new contract id
4. Returns `contract_id` → UI redirects to `/contracts/[id]`

---

### 7. Smart Contract Builder Refactor

**Clause Library (`src/components/contracts/clause-library.tsx`):** 6 built-in
clauses: Kill Fee, Revision Cap, Scope Lock, IP Transfer, NDA, Late Payment

- Each has description, "why this matters" tooltip, editable default text
- Toggle on/off; saved to `contract_details.clauses` JSONB
- Pro-locked overlay when tier is free

**AI Plain-Language Summary:**

- `src/components/contracts/contract-plain-language-summary.tsx`
- "Generate Summary" button → `POST /api/contracts/generate-summary`
- Displayed alongside legal contract, clearly labeled as AI-generated

**API route (`src/app/api/contracts/generate-summary/route.ts`):**

- OpenRouter + `stepfun/step-3.5-flash`
- Tier-gated (Pro only via `canUseAiSummary`)
- Upserts result to `contract_details.plain_language_summary`

**Auto-flow on signing (webhooks updated):**

- `src/app/api/webhooks/docusign/route.ts`
- `src/app/api/webhooks/dropbox-sign/route.ts`
- On `signed_by_both`: set contract active → `autoCreateProjectFromContract()` →
  creates `Project` + `Milestone` rows from `contract_details.milestones` JSONB
  → notifies user

---

### 8. Milestone-Based Project Management

**API routes:**

- `GET/POST /api/milestones` - list by project + create
- `PATCH/DELETE /api/milestones/[id]` - status update, file add, revision
  request
- `GET/POST /api/change-orders` - list by project + create
- `PATCH /api/change-orders/[id]/approve`

**Components (`src/components/milestones/`):**

- `milestone-card.tsx` - status badge, due date, deliverable files, revision
  count
- `milestone-form.tsx` - create/edit
- `milestone-status-badge.tsx`
- `deliverable-upload.tsx` - Supabase Storage upload to `deliverables/` bucket
- `change-order-form.tsx` - description, amount, timeline impact
- `change-order-card.tsx` - status + approval actions
- `milestones-tab.tsx` - full tab for project detail page

Project detail page updated with "Milestones" tab.

---

### 9. Client Portal

**Token-based, no auth required.**

- `src/app/portal/[token]/page.tsx` - public page
  - Validates `portal_token` against `projects.portal_token`
  - Shows project name, milestones with status, deliverable files
  - "Approve" and "Request Revision" buttons
  - No platform branding - freelancer business name + logo only

**API routes:**

- `GET /api/portal/[token]` - validate token + return project + milestones
- `POST /api/portal/[token]/milestones/[id]/approve`
- `POST /api/portal/[token]/milestones/[id]/revision`

All portal routes use admin client after token validation - never exposed to
browser.

---

### 10. AI Matching Engine

**Embedding pipeline (`supabase/functions/generate-embeddings/index.ts`):**

- Deno Edge Function, fire-and-forget
- Accepts `{ type, id, user_id, text }` - routes to `profile_embeddings`,
  `case_studies.outcome_embedding`, or `projects.problem_embedding`
- Calls OpenRouter `openai/text-embedding-3-small` for 1536-dim vectors

**Client helper (`src/lib/embeddings.ts`):**

```ts
export async function triggerEmbedding(params): Promise<void>;
// fire-and-forget - never awaited
```

**Matching API (`src/app/api/matching/run/route.ts`):**

1. Fetch project's `problem_embedding`
2. Load all `profile_embeddings` where `specialty_embedding IS NOT NULL`
3. JS-side cosine similarity → top 10 candidates
4. Send top 10 to OpenRouter (stepfun/step-3.5-flash) for score (0–100) +
   reasons
5. Upsert into `matches` table

**Components (`src/components/matching/`):**

- `matches-page-client.tsx` - "Your Matches" list with score + reasons + project
  brief
- `match-preferences-form.tsx` - industry, budget, project size, timezone
  preferences (Pro only)

**Pages:**

- `src/app/(dashboard)/matches/page.tsx`

Sidebar updated with "Matches" nav item.

---

## Architecture Decisions

| Decision                                  | Rationale                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| Satellite tables for profiles + contracts | Keeps main tables lean; prevents field exposure if query is logged/leaked |
| RLS-only tier enforcement (no triggers)   | Consistent with existing invoice/project/expense gating pattern           |
| JS-side cosine similarity                 | Avoids SQL RPC complexity for MVP; acceptable at <1000 freelancers        |
| Fire-and-forget embedding calls           | Embedding latency shouldn't block user-facing operations                  |
| Token-based client portal                 | No client auth required; simpler for freelancer to share a link           |
| Admin client for public/portal reads      | No anon RLS policies needed; controlled filtering in API routes           |
| OpenRouter for all AI                     | Single provider, consistent auth, user's explicit requirement             |

---

## Environment Variables Required

| Variable                     | Purpose                                     |
| ---------------------------- | ------------------------------------------- |
| `OPENROUTER_API_KEY`         | AI features (summary, matching, embeddings) |
| `NEXT_PUBLIC_SUPABASE_URL`   | Supabase project URL                        |
| `SUPABASE_SERVICE_ROLE_KEY`  | Admin client for portal + public profile    |
| `NEXT_PUBLIC_APP_URL`        | OpenRouter HTTP-Referer header              |
| `SUPABASE_EDGE_FUNCTION_URL` | Embedding pipeline trigger                  |
| `SUPABASE_ANON_KEY`          | Edge Function auth header                   |

---

## Known Gaps / Phase 2 Work

- `proof_of_work_cards` - DB + types exist, no UI yet
- Proposal PDF generation - `/api/proposals/generate-pdf` returns 501
- `brief_quality_score` - DB column exists, no AI generation wired
- `triggerEmbedding()` - not yet called from profile-save or case-study-save API
  routes
- Full pgvector SQL RPC (`match_profiles`) - JS-side cosine is MVP, not
  production-scale
- Client-as-user auth - clients are still freelancer-managed records (no client
  login)
- Public marketplace/directory page - Phase 3
