# PayShield - Full Workflow Inventory

**Date:** 2026-04-04 **Branch:** `feature/phase1-platform`

---

## Authentication & User Setup

### 1. Sign Up

- **Entry:** `src/app/(auth)/signup/page.tsx`
- **Steps:** User enters email + password + name → Supabase `auth.signUp()` →
  redirect to onboarding
- **Side-effects:** None (DB trigger fires on auth record creation)

### 2. Onboarding / New User Setup

- **Entry:** `src/app/(auth)/onboarding/page.tsx`
- **Steps:** Step 1: accept ToS → Step 2: enter business name → profile created
- **Side-effects:**
  - Postgres trigger creates `profiles`, `subscription_details`,
    `profile_details`, `profile_embeddings`, `match_preferences` rows
  - User starts on Free tier

### 3. OAuth Callback

- **Entry:** `src/app/api/auth/callback/route.ts`
- **Steps:** Receive auth code → `exchangeCodeForSession()` → redirect
  `/onboarding` (success) or `/login?error=auth_failed` (fail)

### 4. Sign Out

- **Entry:** Dashboard header
- **API:** `GET /api/auth/signout`
- **Steps:** `auth.signOut()` → redirect to login

---

## Invoice Lifecycle

### 5. Create Invoice

- **Entry:** `src/app/(dashboard)/invoices/new/page.tsx`
- **Steps:** Select client → add line items → set tax/discount/due date → save
  as `draft`

### 6. Update Invoice

- **API:** `PATCH /api/invoices/[id]`
- **Steps:** Edit line items, tax, discount, due date → recalculate derived
  amounts (subtotal, tax_amount, total)

### 7. Send Invoice

- **API:** `POST /api/invoice/send`
- **Steps:**
  1. Update invoice status → `sent`
  2. Postgres trigger fires Edge Function to send email via Resend
  3. Create reminder stages based on tier:
     - Free: Stage 1 only (overdue email)
     - Pro: Stages 1–5 (escalating reminders + demand letter)

### 8. Invoice Viewed Tracking

- **API:** `GET /api/invoice/track?id=&t=`
- **Steps:** HMAC token verified → increment `invoice_metrics.view_count` → if
  first view: set `first_viewed_at` + create notification → if status=`sent`:
  transition to `viewed` → return 1×1 transparent GIF
- **Side-effects:** Invoice status `sent` → `viewed`, notification created

### 9. Send Reminder (Manual)

- **API:** `POST /api/invoice/send-reminder`
- **Steps:**
  1. Find next pending reminder stage
  2. Stages 1–4: build email from template → send via Resend
  3. Stage 5 (demand letter): mark sent but don't email - demand letter flow
     handles delivery
  4. Mark `reminder_stages.sent_at = now()` + create notification

### 10. Apply Late Fee (Manual)

- **API:** `POST /api/invoice/apply-late-fee`
- **Steps:** Verify not already paid/cancelled → calculate fee using
  `late_fee_type` (percentage or fixed) + `late_fee_value` → update invoice
  amount → set `invoice_metrics.late_fee_applied_at` → create notification

### 11. Apply Late Fees (Cron)

- **API:** `GET /api/cron/apply-late-fees` (requires `CRON_SECRET` bearer token)
- **Steps:** Find overdue invoices without fees where grace period has elapsed →
  apply late fee logic (same as manual) → return `{ applied: count, results }`
- **Trigger:** External cron scheduler (nightly)

### 12. Send Demand Letter

- **API:** `POST /api/invoice/demand-letter`
- **Actions:**
  - `generate` → fill HTML template → save to `demand_letters` → return HTML
    preview
  - `send_email` → generate PDF → email to client with attachment → set
    `sent_via='email'`, `sent_at`
  - `download_pdf` → generate PDF → return as attachment → set `sent_via='pdf'`,
    `sent_at`

### 13. Mark Invoice as Paid

- **API:** `POST /api/invoice/mark-paid`
- **Steps:** Update status → `paid`, set `paid_date` → skip all pending reminder
  stages → create notification

---

## Contract Lifecycle

### 14. Create Contract

- **Entry:** `src/app/(dashboard)/contracts/new/page.tsx`
- **Steps:** Select client → enter title + content (markdown) → insert with
  `status: draft` → `contract_workflow` + `contract_details` rows auto-created
  via trigger

### 15. Generate Contract PDF

- **API:** `POST /api/contracts/generate-pdf`
- **Steps:** Fetch contract → render markdown → generate PDF → upload to
  Supabase Storage (`pdfs/`) → update `contracts.pdf_url`

### 16. Send Contract for Digital Signing

- **API:** `POST /api/contracts/send-for-signing`
- **Steps:**
  1. Verify PDF exists + client email present + signing credentials connected
  2. DocuSign: refresh token if needed → upload PDF → create envelope → get
     signing URL
  3. Update `contract_workflow`: `status=signing_pending`, `signing_envelope_id`

### 17. DocuSign Signing Webhook

- **Entry:** `POST /api/webhooks/docusign`
- **Steps:** Verify HMAC signature → on `envelope-completed`: update workflow
  `status=signed_by_both` → set timestamps → create notification → **auto-create
  project from contract milestones**

### 18. Dropbox Sign Signing Webhook

- **Entry:** `POST /api/webhooks/dropbox-sign`
- **Steps:** Verify event hash → on `signature_request_signed`: set
  `client_signed_at` → on `signature_request_all_signed`:
  `status=signed_by_both` → timestamps → notification → **auto-create project**

### 19. Connect DocuSign OAuth

- **Entry:** Settings page → `GET /api/auth/docusign/callback`
- **Steps:** OAuth authorize redirect → exchange code for tokens → store in
  `signing_credentials` → redirect `/settings?signing=connected`

### 20. Generate AI Plain-Language Summary

- **API:** `POST /api/contracts/generate-summary`
- **Steps:** Check tier (Pro only) → fetch `contract_details.content_md` → call
  OpenRouter (`stepfun/step-3.5-flash`) with prompt to summarize in plain
  language → upsert to `contract_details.plain_language_summary`

### 21. Update Contract Content

- **API:** `PATCH /api/contracts/[id]`
- **Steps:** Update `content_html` → PDF must be regenerated manually

---

## Proposal Lifecycle

### 22. Create Proposal

- **API:** `POST /api/proposals`
- **Steps:** Check tier (Pro only) → accept client, title, intro, scope,
  milestones, pricing_breakdown, case_study_refs, timeline_weeks, expires_at →
  insert with `status: draft`

### 23. Update Proposal

- **API:** `PATCH /api/proposals/[id]`
- **Steps:** Update any editable fields while in draft

### 24. Send Proposal

- **API:** `POST /api/proposals/send`
- **Steps:** Fetch proposal + client → send email via Resend with proposal link
  → set `status=sent`, `sent_at`

### 25. Accept Proposal → Auto-Create Contract

- **API:** `POST /api/proposals/accept`
- **Steps:**
  1. Build contract markdown from proposal scope + milestones
  2. Create `contracts` row
  3. Create `contract_details` with milestones JSONB + clause stubs
  4. Update proposal: `status=accepted`, `accepted_at`,
     `auto_generated_contract_id`
  5. Return `contract_id` → UI redirects to `/contracts/[id]`

### 26. Generate Proposal PDF

- **API:** `POST /api/proposals/generate-pdf`
- **Steps:** Render proposal as PDF → store in Supabase Storage _(stub,
  Phase 2)_

---

## Project & Milestone Lifecycle

### 27. Create Project (Manual)

- **Entry:** `src/app/(dashboard)/projects/new/page.tsx`
- **Steps:** Enter name, description, client → insert project → portal token
  auto-generated

### 28. Auto-Create Project (from signed contract)

- **Trigger:** DocuSign or Dropbox Sign webhook on `signed_by_both`
- **Function:** `src/lib/contracts/auto-project.ts` →
  `autoCreateProjectFromContract()`
- **Steps:**
  1. Create `projects` row (linked to contract, `portal_enabled=true`, token
     pre-generated)
  2. Insert `milestones` rows from `contract_details.milestones` JSONB
  3. Create notification: "Contract signed - project created with X milestones"

### 29. Create Milestone (Manual)

- **API:** `POST /api/milestones`
- **Steps:** Check tier (Free: max 5/project) → insert with `status=not_started`

### 30. Update Milestone Status

- **API:** `PATCH /api/milestones/[id]`
- **Steps:** Update status, add deliverable files, add revision requests

### 31. Create Change Order

- **API:** `POST /api/change-orders`
- **Steps:** Check tier (Free: max 2/project) → insert with `status=draft` →
  displays scope creep counter on project detail

### 32. Approve Change Order

- **API:** `PATCH /api/change-orders/[id]/approve`
- **Steps:** Set `status=approved`, `approved_at`

---

## Client Portal (Token-Based)

### 33. View Client Portal

- **Entry:** `/portal/[token]`
- **API:** `GET /api/portal/[token]`
- **Steps:** Validate token vs `projects.portal_token` where
  `portal_enabled=true` → fetch project + milestones + freelancer public details
  (via admin client) → render portal UI with no platform branding

### 34. Client Approves Milestone

- **API:** `POST /api/portal/[token]/milestones/[id]/approve`
- **Steps:** Validate token + milestone ownership → set `status=approved`

### 35. Client Requests Revision

- **API:** `POST /api/portal/[token]/milestones/[id]/revision`
- **Steps:** Validate token → check `revision_count < revision_limit` → set
  `status=revision_requested` → increment `revision_count` → create notification
  to freelancer

---

## AI Matching Engine

### 36. Run Matching Algorithm

- **API:** `POST /api/matching/run`
- **Steps:**
  1. Fetch project; generate `problem_embedding` if missing (OpenRouter
     `openai/text-embedding-3-small`)
  2. Load all `profile_embeddings` rows
  3. JS-side cosine similarity → top 10 candidates
  4. For each candidate: fetch profile + specialty + public case studies → send
     to OpenRouter (`stepfun/step-3.5-flash`) → parse `{ score, reasons }`
     response
  5. Upsert 10 `matches` rows with `vector_similarity`, `match_score`,
     `match_reasons[]`

### 37. Freelancer Responds to Match

- **API:** `PUT /api/matches/[id]`
- **Steps:** Update `status` → `viewed` | `accepted` | `declined`

### 38. Generate Embeddings (Edge Function)

- **Entry:** `supabase/functions/generate-embeddings/index.ts` (fire-and-forget)
- **Steps:** Accept `{ type, id, user_id, text }` → call OpenRouter
  `openai/text-embedding-3-small` → store vector in `profile_embeddings`,
  `case_studies.outcome_embedding`, or `projects.problem_embedding`
- **Trigger:** Called via `src/lib/embeddings.ts:triggerEmbedding()` from
  profile-save / case-study-save API routes

---

## Freelancer Public Profile

### 39. View Public Profile

- **Entry:** `/[slug]` (no auth required)
- **API:** `GET /api/profile/[slug]`
- **Steps:** Fetch profile + `profile_details` by `profile_url_slug` (via admin
  client) → fetch specialty_stack + public case studies → render with SEO meta
  tags, no platform branding

### 40. Edit Profile

- **Entry:** `src/app/(dashboard)/profile/page.tsx`
- **API:** Multiple: `POST /api/settings/profile`, `POST /api/profile/slug`,
  specialty-stack + case-study routes
- **Steps:** Update bio, timezone, languages, availability, rate, slug → trigger
  embedding regeneration

### 41. Manage Specialty Stack

- **API:** `POST /api/specialty-stack` /
  `PATCH/DELETE /api/specialty-stack/[id]`
- **Steps:** Add/reorder/remove tags (Free: max 10, Pro: unlimited) → used in
  matching + public profile

### 42. Manage Case Studies

- **API:** `POST /api/case-studies` / `PATCH/DELETE /api/case-studies/[id]`
- **Steps:** Create/edit (Free: max 2, Pro: unlimited) → `is_public=true` shows
  on public profile → `outcome_embedding` generated for matching

---

## Billing & Subscription

### 43. Upgrade to Pro (Stripe Checkout)

- **Entry:** `/upgrade` page
- **API:** `POST /api/stripe/checkout`
- **Steps:** Create Stripe Checkout session (mode=subscription) with price_id +
  metadata → return URL → user redirected to Stripe

### 44. Stripe Webhook: Checkout Completed

- **Entry:** `POST /api/webhooks/stripe`
- **Steps:** Verify signature → `checkout.session.completed` event → update
  `subscription_details.subscription_tier = 'pro'` + store `stripe_customer_id`
- **Side-effects:** User gets Pro features immediately

### 45. Stripe Webhook: Subscription Cancelled

- **Entry:** `POST /api/webhooks/stripe`
- **Steps:** `customer.subscription.deleted` → find user by `stripe_customer_id`
  → set `subscription_tier = 'free'`

### 46. Stripe Customer Portal

- **API:** `POST /api/stripe/portal`
- **Steps:** Get user's `stripe_customer_id` → create Stripe billing portal
  session → return URL

---

## Supporting Features

### 47. Track Expenses

- **Entry:** `src/app/(dashboard)/expenses/new/page.tsx`
- **Steps:** Log amount, category, date, description, optional project_id →
  store in `expenses`

### 48. Log Time

- **Entry:** `src/app/(dashboard)/time/page.tsx`
- **Steps:** Log project, duration, description, date → store in `time_entries`
  → used for invoicing/reporting

### 49. Notifications

- **API:** `GET /api/notifications`
- **Created by:** All major workflow events (invoice viewed/paid, contract
  signed, milestone approved, reminder sent, match received)
- **Function:** `src/lib/notifications.ts:createNotification()`

### 50. Dashboard Overview

- **Entry:** `src/app/(dashboard)/page.tsx`
- **Steps:** Load summary stats (pending invoices, overdue amounts, active
  projects, upcoming milestones), recent activity, notifications

---

## Key Automation Patterns

| Pattern               | Trigger                             | What Happens                                         |
| --------------------- | ----------------------------------- | ---------------------------------------------------- |
| Email on invoice send | Status change → Postgres trigger    | Edge Function sends email via Resend                 |
| Reminder pipeline     | Manual or cron                      | Escalating emails; demand letter at stage 5          |
| Demand letter         | Manual action                       | PDF generated, emailed or downloaded                 |
| Late fees (cron)      | External scheduler (nightly)        | Auto-apply fees after grace period                   |
| Auto-create project   | DocuSign / Dropbox Sign webhook     | Project + milestones created from contract           |
| Auto-create contract  | Proposal accept                     | Contract + contract_details from proposal            |
| AI matching           | Manual trigger per project          | Embeddings → cosine sim → AI scoring → match records |
| Embeddings            | Fire-and-forget from API routes     | Profile/case study/project vectors stored            |
| Tier downgrade        | Stripe subscription.deleted webhook | User reverts to Free immediately                     |

---

## Environment Variables Required

| Variable                     | Used By                               |
| ---------------------------- | ------------------------------------- |
| `OPENROUTER_API_KEY`         | Matching, AI summary, embeddings      |
| `NEXT_PUBLIC_SUPABASE_URL`   | All Supabase clients                  |
| `SUPABASE_SERVICE_ROLE_KEY`  | Admin client (portal, public profile) |
| `NEXT_PUBLIC_APP_URL`        | OpenRouter HTTP-Referer               |
| `SUPABASE_EDGE_FUNCTION_URL` | Embedding trigger                     |
| `SUPABASE_ANON_KEY`          | Edge Function auth                    |
| `RESEND_API_KEY`             | Email delivery                        |
| `STRIPE_SECRET_KEY`          | Checkout, portal, webhooks            |
| `STRIPE_WEBHOOK_SECRET`      | Webhook signature verification        |
| `STRIPE_PRICE_MONTHLY_ID`    | Pro monthly checkout                  |
| `STRIPE_PRICE_YEARLY_ID`     | Pro annual checkout                   |
| `DOCUSIGN_CLIENT_ID`         | DocuSign OAuth                        |
| `DOCUSIGN_CLIENT_SECRET`     | DocuSign OAuth                        |
| `CRON_SECRET`                | Late fee cron auth                    |
| `TRACKING_HMAC_SECRET`       | Invoice view pixel token              |
