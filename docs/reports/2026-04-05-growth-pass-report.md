# App-Wide Bug Fixes, UX Improvements & Growth Pass - Report

**Date:** 2026-04-05 **Branch:** dev

---

## Phase A - Bug Fixes

### A1. Select components showing raw values instead of labels

Fixed across 13+ files. Base UI's `SelectValue` doesn't support render function
children like Radix - replaced all `{(value) => ...}` patterns with direct
resolved text children.

**Files fixed:**

- `src/components/contracts/contract-form.tsx` - service type, IP transfer,
  client
- `src/components/proposals/proposal-form.tsx` - client, project
- `src/components/time/time-entry-form.tsx` - project
- `src/components/invoices/invoice-form.tsx` - client
- `src/components/expenses/expense-form.tsx`
- `src/components/time/timer-widget.tsx`
- `src/components/tasks/task-detail-client.tsx`
- `src/components/tasks/task-project-selector.tsx`
- `src/components/tasks/task-filters.tsx`
- `src/components/tasks/task-list.tsx`
- `src/components/projects/project-form.tsx`
- `src/components/projects/project-quick-create.tsx`
- `src/components/profile/profile-form.tsx` - availability

### A2. Contract creation "status column not found"

- **Root cause:** Migration 013 moved `status` from `contracts` to
  `contract_workflow` table
- **Fix:** Removed `status: "draft"` from insert in
  `src/components/contracts/contract-form.tsx`

### A3. Log Time modal not saving

- **Fix:** Added error destructuring from insert response + `toast`
  notifications in `src/components/time/time-entry-form.tsx`

---

## Phase B - UX Improvements

### B1. Timezone searchable dropdown

- `src/components/profile/profile-form.tsx` - grouped Select (~50 zones across
  Americas, Europe, Asia/Pacific, Africa)

### B2. Languages multi-select dropdown

- `src/components/profile/profile-form.tsx` - multi-select (30 common languages,
  checkmark prefix)

### B3. Specialty tags dropdown with predefined options per category

- `src/components/profile/specialty-stack-editor.tsx` - `CATEGORY_OPTIONS`
  (tech: 28, industry: 18, service-type: 15) + "Custom..." fallback

### B4. Case study metrics - multiple

- `src/components/profile/case-study-form.tsx` - dynamic add/remove list, stored
  as newline-separated

### B5. Invoice number prefilled but editable

- `src/components/invoices/invoice-form.tsx` - changed from const to useState,
  removed disabled

### B6. Contract form label & option fixes

- Removed "(markdown)" labels from scope and review tabs
- Removed redundant "Add one" in milestone list
- Added 6 more service types

### B7. Date selector in Log Time

- `src/components/time/time-entry-form.tsx` - date picker field

### B8. Task sidebar GitHub-style

- `src/components/tasks/task-sheet.tsx` - complete rewrite with editable title,
  badges, metadata table

### B9. Hide matching preferences

- `src/components/settings/settings-content.tsx` - removed section, kept for
  Phase 2

---

## Phase C - Onboarding Expansion

5-step wizard in `src/app/(auth)/onboarding/page.tsx`:

1. TOS acceptance
2. Profile basics (display name, business name, timezone)
3. Service setup (service type, pricing model, hourly rate)
4. First client (optional name + email)
5. Ready screen (next steps checklist)

---

## Phase D - Growth & Marketing

### D4. GA4 Tracking

- `src/components/analytics/google-analytics.tsx` - PageViewTracker + trackEvent
  helper
- `src/types/gtag.d.ts` �� Window interface augmentation
- `src/app/layout.tsx` - integrated GoogleAnalytics component

**trackEvent calls:**

| Event                  | Location                                     |
| ---------------------- | -------------------------------------------- |
| `sign_up`              | `src/app/(auth)/signup/page.tsx`             |
| `onboarding_complete`  | `src/app/(auth)/onboarding/page.tsx`         |
| `create_invoice`       | `src/components/invoices/invoice-form.tsx`   |
| `create_contract`      | `src/components/contracts/contract-form.tsx` |
| `begin_checkout`       | `src/app/(dashboard)/upgrade/page.tsx`       |
| `upgrade_prompt_click` | usage meter + contextual banners             |

### D1 + D3. Paywall & Pro Conversion

- `src/components/layout/upgrade-banner.tsx` - reusable contextual upgrade
  banner
- Added to invoices page (2+ of 3 used) and contracts page (1 of 1 used)
- Improved upgrade page copy

### D2 + D6. Retention & Copy

- Improved empty states with icons, benefit-focused copy, and CTA buttons
  (invoices, contracts, expenses, clients)
- Dynamic page subtitles (value prop when empty, counts when populated)

### D5. Welcome Email Sequence

- `src/lib/emails/welcome-sequence.ts` - 4-email drip (day 0, 2, 5, 10)
- `src/app/api/cron/welcome-drip/route.ts` - daily cron job
- `src/app/api/auth/callback/route.ts` - day-0 email on signup
- `supabase/migrations/017_welcome_email_tracking.sql` - tracking column

---

## Additional Fixes

- Clauses locked for Pro: changed tier query to `subscription_details` table
- Fixed 3 TypeScript errors in onboarding page

## Files Created

1. `src/components/analytics/google-analytics.tsx`
2. `src/types/gtag.d.ts`
3. `src/components/layout/upgrade-banner.tsx`
4. `src/lib/emails/welcome-sequence.ts`
5. `src/app/api/cron/welcome-drip/route.ts`
6. `supabase/migrations/017_welcome_email_tracking.sql`
