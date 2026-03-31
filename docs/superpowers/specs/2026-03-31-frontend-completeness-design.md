# PayShield Frontend Completeness Overhaul

> **Date**: 2026-03-31 **Scope**: Fix all missing features, unimplemented
> buttons, incomplete workflows, add Supabase realtime, security hardening, and
> code quality fixes.

---

## Context

An audit of the PayShield frontend revealed 34 gaps across 5 categories: missing
features (e-signature, search, notifications, help, late fee automation), zero
Supabase realtime subscriptions (23 stale-data opportunities), webhook security
holes, and code quality issues. This spec addresses all of them.

---

## Phase 1: Security Hardening + Code Quality

### 1.1 Webhook Signature Verification

**DocuSign** (`src/app/api/webhooks/docusign/route.ts`):

- Add HMAC-SHA256 verification using `X-DocuSign-Signature-1` header
- Compute HMAC with `DOCUSIGN_WEBHOOK_SECRET` env var
- Compare using `crypto.timingSafeEqual`; return 401 on mismatch
- Remove misleading comment on line 16

**Dropbox Sign** (`src/app/api/webhooks/dropbox-sign/route.ts`):

- Verify event hash: HMAC-SHA256 of event payload using `DROPBOX_SIGN_API_KEY`
- Compare `event.event_hash` with computed value
- Return 401 on mismatch
- Remove misleading comment on line 16

### 1.2 Environment Variable Validation

**Create** `src/lib/env.ts`:

- Zod schema validating all required vars at import time
- Server vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL`
- Optional vars: `DOCUSIGN_*`, `DROPBOX_SIGN_*`, `STRIPE_PRICE_*`, `CRON_SECRET`
- Export typed `env` object; import in `lib/stripe.ts`, `lib/resend.ts`,
  `lib/supabase/server.ts`
- Separate `clientEnv` for `NEXT_PUBLIC_*` vars only

### 1.3 OAuth Callback Comment Cleanup

- `src/app/api/auth/docusign/callback/route.ts` line 25: Remove "In production,
  replace this..." — the code IS doing the real exchange
- `src/app/api/auth/dropbox-sign/callback/route.ts` line 24: Same fix

### 1.4 Grace Days Validation

**Modify** `src/components/settings/settings-content.tsx`:

- Add JS validation in `handleSaveProfile`: grace days must be integer 1-90,
  late fee value must be non-negative (max 100 if percentage)
- Show inline error below the input; prevent form submission on invalid values
- Widen HTML `max` from 30 to 90 to match actual business needs

### 1.5 Settings Error Handling

**Modify** `src/components/settings/settings-content.tsx`:

- Wrap `fetch` in `handleSaveProfile` with try/catch for network errors
- Check `response.ok` before calling `router.refresh()`
- Show toast (sonner) on error and success
- Add same pattern to Stripe portal button onClick (line 261-264)

### New env vars needed:

- `DOCUSIGN_WEBHOOK_SECRET` — for webhook HMAC verification
- `DROPBOX_SIGN_API_KEY` — for webhook event hash verification

---

## Phase 2: Late Fee Automation

### 2.1 Daily Cron Job

**Create** `vercel.json`:

```json
{
  "crons": [{ "path": "/api/cron/apply-late-fees", "schedule": "0 8 * * *" }]
}
```

**Create** `src/app/api/cron/apply-late-fees/route.ts`:

- Verify `Authorization: Bearer <CRON_SECRET>` header
- Use admin Supabase client (service role key)
- Query overdue invoices where `late_fee_applied_at IS NULL` and a
  `late_fee_warning` reminder stage was sent
- For each: load user profile, call `shouldApplyLateFee(sent_at, grace_days)`
  from `lib/late-fees.ts`
- If true: call `calculateLateFee()` and update invoice
- Return summary of applied fees

### 2.2 Manual Apply Late Fee Button

**Create** `src/components/invoices/apply-late-fee-button.tsx`:

- Client component shown on invoice detail when: status is `overdue`,
  `late_fee_applied_at` is null, profile has `late_fee_value > 0`
- POST to existing `/api/invoice/apply-late-fee` endpoint
- Loading state, toast on success/error, `router.refresh()` on success
- Display calculated fee amount as preview

**Modify** `src/app/(dashboard)/invoices/[id]/page.tsx`:

- Add `<ApplyLateFeeButton>` in the Payment section (around line 416)

### New env vars needed:

- `CRON_SECRET` — Vercel cron authentication

---

## Phase 3: Search / Command Palette

### 3.1 Search API

**Create** `src/app/api/search/route.ts`:

- GET handler with `?q=<query>` parameter
- Authenticate via Supabase server client
- Parallel `ilike` queries on 6 tables:
  - `invoices`: `invoice_number` + joined client name
  - `clients`: `name`, `email`, `company`
  - `contracts`: `title`
  - `projects`: `name`
  - `tasks`: `title`
  - `expenses`: `description`
- Return `{ category, id, title, subtitle, href }[]` shape, 5 results per
  category max

### 3.2 Command Palette Component

**Create** `src/components/layout/command-search.tsx`:

- Uses existing `CommandDialog`, `CommandInput`, `CommandList`, `CommandGroup`,
  `CommandItem` from `src/components/ui/command.tsx`
- Cmd+K / Ctrl+K keyboard shortcut
- Debounced fetch (300ms) to `/api/search?q=...`
- Results grouped by category with matching sidebar icons (Receipt, Users,
  FileSignature, FolderKanban, CheckSquare, CreditCard)
- Each item navigates via `router.push(href)` and closes dialog
- Empty state: show recent items from localStorage (last 5 visited)

### 3.3 Topbar Integration

**Create** `src/components/layout/topbar-search.tsx`:

- Client component replacing the `<input>` in topbar
- Renders same styled input (readonly, visual trigger only)
- On click/focus: opens `CommandSearch` dialog
- Shows `⌘K` hint badge inside input

**Modify** `src/components/layout/topbar.tsx`:

- Replace `<input>` (lines 39-43) with `<TopbarSearch />`
- Keep Topbar as server component (only search portion becomes client)

---

## Phase 4: Notifications + Help

### 4.1 Notification System

**Database**: Create `notifications` table via Supabase SQL migration
(`supabase/migrations/010_notifications.sql`):

- `id`, `user_id`, `type` (enum: invoice_paid, invoice_viewed, reminder_sent,
  contract_signed, late_fee_applied), `title`, `message`, `resource_type`,
  `resource_id`, `read`, `created_at`
- RLS: users can only read/update their own notifications

**Notification generation**: Add notification inserts in existing API routes:

- `/api/invoice/mark-paid` → "Invoice #X marked as paid"
- `/api/invoice/track` (when `first_viewed_at` is set) → "Client viewed Invoice
  #X"
- `/api/invoice/send-reminder` → "Reminder sent for Invoice #X"
- `/api/webhooks/docusign` → "Contract signed via DocuSign"
- `/api/invoice/apply-late-fee` → "Late fee applied to Invoice #X"
- `/api/cron/apply-late-fees` → "Automatic late fee applied to Invoice #X"

**Create** `src/app/api/notifications/route.ts`:

- GET: fetch latest 20 notifications for current user, ordered by created_at
  desc
- PATCH: mark notification(s) as read

**Create** `src/components/layout/notification-dropdown.tsx`:

- Client component rendered in topbar replacing the Bell button
- Click opens a Popover (shadcn) with notification list
- Unread count badge on the bell icon
- Each notification links to its resource (invoice detail, contract detail,
  etc.)
- "Mark all as read" button
- Supabase realtime subscription on `notifications` table for live updates

**Modify** `src/components/layout/topbar.tsx`:

- Replace Bell `<button>` (lines 47-49) with
  `<NotificationDropdown userId={user.id} />`

### 4.2 Help Page

**Create** `src/app/(dashboard)/help/page.tsx`:

- Server component with static help content
- Sections: Getting Started, Invoicing, Contracts, Time Tracking, Reminders &
  Escalation, Settings, Keyboard Shortcuts
- Each section is a collapsible FAQ using shadcn Accordion (will need to add via
  `npx shadcn@latest add accordion`)
- Link to support email at the bottom
- No API needed — purely static content

**Modify** `src/components/layout/topbar.tsx`:

- Replace HelpCircle `<button>` (lines 50-52) with `<Link href="/help">`
  wrapping the same icon

---

## Phase 5: Supabase Realtime (Comprehensive)

### 5.1 Infrastructure

**Prerequisite (manual)**: Enable Supabase Realtime replication on tables:
`invoices`, `contracts`, `time_entries`, `tasks`, `reminder_stages`, `expenses`,
`clients`, `projects`, `notifications`.

**Create** `src/hooks/use-realtime-subscription.ts`:

```typescript
function useRealtimeSubscription<T>(
  table: string,
  options: {
    event?: "INSERT" | "UPDATE" | "DELETE" | "*";
    filter?: string; // e.g. "user_id=eq.abc123"
    onInsert?: (row: T) => void;
    onUpdate?: (row: T) => void;
    onDelete?: (old: { id: string }) => void;
    onChange?: () => void;
  },
): void;
```

- Creates Supabase browser client channel
- Subscribes to `postgres_changes` for table/event/filter
- Cleans up channel on unmount
- Stable callback refs to avoid resubscription

**Create** `src/hooks/use-realtime-refresh.ts`:

```typescript
function useRealtimeRefresh(tables: string[], filter?: string): void;
```

- Convenience hook that calls `router.refresh()` on any change
- Wraps `useRealtimeSubscription` for each table
- Debounces refresh (500ms) to avoid rapid-fire re-renders

**Create** `src/components/realtime-refresher.tsx`:

- Generic client component:
  `<RealtimeRefresher tables={["invoices"]} filter="user_id=eq.xxx" />`
- Renders nothing visible — purely a subscription holder
- Calls `useRealtimeRefresh` internally

### 5.2 Critical Realtime (4 spots)

| Page                 | Tables                                  | File to Modify                                                               |
| -------------------- | --------------------------------------- | ---------------------------------------------------------------------------- |
| Dashboard            | invoices, time_entries, reminder_stages | `src/app/(dashboard)/page.tsx` — add `<RealtimeRefresher>`                   |
| Invoice detail       | invoices, reminder_stages               | `src/app/(dashboard)/invoices/[id]/page.tsx` — add `<RealtimeRefresher>`     |
| Contract detail/list | contracts                               | `src/app/(dashboard)/contracts/page.tsx` — add `<RealtimeRefresher>`         |
| Timer widget         | time_entries (is_running=true)          | `src/components/time/timer-widget.tsx` — add subscription for cross-tab sync |

### 5.3 High Priority Realtime (4 spots)

| Page                   | Tables                    | File to Modify                          |
| ---------------------- | ------------------------- | --------------------------------------- |
| Tasks board/list       | tasks                     | `src/app/(dashboard)/tasks/page.tsx`    |
| Invoice list           | invoices                  | `src/app/(dashboard)/invoices/page.tsx` |
| Projects page          | tasks, time_entries       | `src/app/(dashboard)/projects/page.tsx` |
| Dashboard overdue list | invoices, reminder_stages | Already covered by dashboard realtime   |

### 5.4 Medium Priority Realtime (4 spots)

| Page                  | Tables        | File to Modify                          |
| --------------------- | ------------- | --------------------------------------- |
| Time weekly view      | time_entries  | `src/app/(dashboard)/time/page.tsx`     |
| Clients list          | clients       | `src/app/(dashboard)/clients/page.tsx`  |
| Expenses table        | expenses      | `src/app/(dashboard)/expenses/page.tsx` |
| Notification dropdown | notifications | Already part of Phase 4 component       |

### 5.5 Mutation Point Cleanup

After adding realtime, evaluate each `router.refresh()` call in mutation
handlers. For pages with realtime subscriptions, the refresh happens
automatically via the subscription — but keep `router.refresh()` as a fallback
for immediate feedback (realtime has ~100-500ms latency). No removals needed.

---

## Phase 6: E-Signature Send (DocuSign Only)

### 6.1 DocuSign Service Layer

**Create** `src/lib/esign/docusign.ts`:

- `sendForSigning({ accessToken, accountId, pdfBuffer, contractTitle, signerEmail, signerName })`
  → `{ envelopeId }`
- POST to DocuSign eSignature REST API v2.1: `/accounts/{accountId}/envelopes`
- PDF sent as base64 document
- Single signer: client email/name
- Envelope status set to "sent"

**Create** `src/lib/esign/refresh-token.ts`:

- `refreshDocuSignToken(refreshToken)` →
  `{ accessToken, refreshToken, expiresAt }`
- POST to `https://account-d.docusign.com/oauth/token` (demo) or
  `account.docusign.com` (prod)
- Update profile's `signing_access_token`, `signing_refresh_token` in Supabase

### 6.2 API Route

**Create** `src/app/api/contracts/send-for-signing/route.ts`:

- POST with `{ contractId }`
- Auth check
- Load contract (must have `pdf_url` + client with email)
- Load profile (must have `signing_provider = 'docusign'`, tokens,
  `docusign_account_id`)
- Refresh token if expired
- Download PDF from Supabase storage
- Call `sendForSigning()`
- Update contract: `status = 'signing_pending'`, `signing_envelope_id`
- Return success

### 6.3 Enable the Button

**Modify** `src/components/contracts/signing-options.tsx`:

- Remove `disabled` and "(Coming in V2)" text
- Add loading state + confirmation dialog before sending
- POST to `/api/contracts/send-for-signing`
- Toast on success/error, `router.refresh()` on success

### 6.4 Status Display

**Modify** `src/app/(dashboard)/contracts/[id]/page.tsx`:

- When `status === 'signing_pending'`: show "Waiting for signature" indicator
- Realtime from Phase 5 auto-updates when DocuSign webhook fires

### New env vars needed:

- `DOCUSIGN_ACCOUNT_ID` — for DocuSign API calls
- `DOCUSIGN_BASE_URL` — `https://demo.docusign.net` (dev) or production URL

### Database changes needed:

- Add `docusign_account_id` column to `profiles` table if not present (store
  during OAuth callback)

---

## Implementation Order

| Order | Phase                             | Files          | Risk   | Dependencies              |
| ----- | --------------------------------- | -------------- | ------ | ------------------------- |
| 1     | Phase 1: Security + Code Quality  | ~6             | Low    | None                      |
| 2     | Phase 2: Late Fee Automation      | ~4             | Low    | Phase 1 (env validation)  |
| 3     | Phase 3: Search / Command Palette | ~4             | Low    | None                      |
| 4     | Phase 4: Notifications + Help     | ~5 + migration | Medium | None                      |
| 5     | Phase 5: Supabase Realtime        | ~14            | Medium | Supabase Dashboard config |
| 6     | Phase 6: E-Signature (DocuSign)   | ~5             | High   | DocuSign sandbox account  |

Total: ~12 new files, ~20 modified files, 1 migration

---

## New Environment Variables Summary

| Variable                  | Phase | Required                       |
| ------------------------- | ----- | ------------------------------ |
| `DOCUSIGN_WEBHOOK_SECRET` | 1     | Yes (for webhook verification) |
| `DROPBOX_SIGN_API_KEY`    | 1     | Yes (for webhook verification) |
| `CRON_SECRET`             | 2     | Yes (Vercel cron auth)         |
| `DOCUSIGN_ACCOUNT_ID`     | 6     | Yes (for API calls)            |
| `DOCUSIGN_BASE_URL`       | 6     | Yes (demo vs production)       |

---

## Supabase Dashboard Prerequisites

Before Phase 5, enable Realtime replication on: `invoices`, `contracts`,
`time_entries`, `tasks`, `reminder_stages`, `expenses`, `clients`, `projects`,
`notifications`

---

## Verification Plan

After each phase:

1. **Phase 1**: Send test webhook payloads without valid signatures →
   expect 401. Send valid → expect 200. Try invalid grace days → expect
   validation error. Check env var missing at startup → expect clear error.
2. **Phase 2**: Manually call cron endpoint with valid CRON_SECRET → verify late
   fees applied. Click "Apply Late Fee" on overdue invoice → verify amount
   updates.
3. **Phase 3**: Press Cmd+K → dialog opens. Type "INV" → see matching invoices.
   Click result → navigate to detail page.
4. **Phase 4**: Mark invoice as paid → notification appears in bell dropdown
   without refresh. Click HelpCircle → navigates to /help page.
5. **Phase 5**: Open dashboard in two tabs. Mark invoice paid in tab A → tab B
   updates stats within 1 second. Start timer in tab A → tab B shows running
   timer.
6. **Phase 6**: Open contract with DocuSign connected → "Send for Signing"
   button enabled. Click → contract appears in DocuSign sandbox. Complete
   signing in sandbox → webhook fires → contract status updates to
   "signed_by_both" automatically.
