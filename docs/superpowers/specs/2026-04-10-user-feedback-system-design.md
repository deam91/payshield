# User Feedback System — Design Spec

## Context

PayShield needs a way for logged-in users to report bugs and request features directly from the dashboard. The system must be globally accessible from every authenticated page, store submissions in Supabase, notify the admin via email, and provide an admin view for managing feedback.

## Overview

- **Trigger**: Sidebar link in the `// system` section, styled identically to other nav links
- **Form**: Right-side Sheet (slide-out panel) with category toggle, title, description, screenshot upload, and auto-captured page URL
- **Backend**: `POST /api/feedback` API route — stores in Supabase `feedback` table, uploads screenshots to Supabase Storage, sends email notification via Resend
- **Admin**: Table view at `/admin/feedback` with status management, filters, and detail expansion
- **Admin sidebar link**: Visible only to admin users, placed above Settings in the `// system` section

---

## 1. Sidebar Trigger

**File**: `src/components/layout/nav-items.ts`, `src/components/layout/sidebar.tsx`

- Add "Feedback" to `bottomNavItems` as the **first** item (above Settings and Help)
- Icon: `ChatBubbleBottomCenterTextIcon` / `ChatBubbleBottomCenterTextSolidIcon` from `@heroicons/react/24`
- Styled identically to other nav links (index number, markers, active state)
- Instead of `<Link>`, renders a `<button>` that opens the Feedback Sheet
- The `NavItem` interface needs an optional `onClick` field. When present, the `NavLink` component renders a `<button>` instead of `<Link>`. The `href` can be set to `""` or `"#"` for non-navigating items.

**Admin link**: Conditionally render an "Admin" nav item above Settings when `isAdminEmail(profile?.email)` is true.
- Icon: `ShieldCheckIcon` / `ShieldCheckSolidIcon`
- Links to `/admin`
- Uses existing `isAdminEmail()` from `src/lib/admin.ts`

---

## 2. Feedback Sheet (Form UI)

**File**: `src/components/layout/feedback-sheet.tsx`

Uses the existing `sheet.tsx` component (right-side variant).

### Form fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| Category | Toggle pills | Yes | "Bug Report" / "Feature Request", default: Bug Report |
| Title | Text input | Yes | Max 120 chars |
| Description | Textarea | Yes | Max 2000 chars |
| Screenshot | File upload | No | Max 5MB, jpg/png/webp. Shows thumbnail preview |
| Page URL | Auto-captured | — | Read-only pill showing current pathname via `usePathname()` |

### Behavior

- Submit button uses primary style with loading spinner during submission
- On success: close sheet, show sonner toast "Feedback sent — thank you!"
- On error: show sonner toast with error message, keep sheet open
- Form resets on successful submission
- Screenshot upload: click-to-upload or drag-and-drop, single file only

### Styling

- Matches existing app patterns: `font-tech-mono` for labels, `text-[9px] uppercase tracking-widest` section headers
- Category pills use the subtle pill style (border + bg opacity, not loud/promotional)
- Consistent with existing form components (`input.tsx`, `textarea.tsx`, `label.tsx`)

---

## 3. Backend — API Route

**File**: `src/app/api/feedback/route.ts`

### `POST /api/feedback`

1. Authenticate user via `supabase.auth.getUser()`
2. Parse `FormData` (multipart for screenshot support)
3. Validate fields:
   - `category`: must be `"bug"` or `"feature"`
   - `title`: string, 1–120 chars
   - `description`: string, 1–2000 chars
   - `screenshot`: optional file, max 5MB, allowed types: image/jpeg, image/png, image/webp
   - `page_url`: string
4. If screenshot provided: upload to Supabase Storage bucket `feedback` with path `{user_id}/{timestamp}-{filename}`
5. Insert into `feedback` table
6. Send email notification via Resend to `ADMIN_EMAILS`
7. Return `{ success: true }` with 201 status

### Error responses

- 401: Not authenticated
- 400: Validation errors (missing/invalid fields)
- 500: Storage or database error

---

## 4. Database — Supabase Table

**Table**: `feedback`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `user_id` | `uuid` | FK → `auth.users`, not null |
| `category` | `text` | not null, check in ('bug', 'feature') |
| `title` | `text` | not null |
| `description` | `text` | not null |
| `screenshot_url` | `text` | nullable |
| `page_url` | `text` | not null |
| `status` | `text` | not null, default 'new', check in ('new', 'reviewed', 'resolved') |
| `created_at` | `timestamptz` | default `now()` |

**RLS policies**:
- Users can INSERT their own feedback (`user_id = auth.uid()`)
- Users can SELECT their own feedback
- Service role can do everything (for admin API)

**Storage bucket**: `feedback` (private, authenticated access)

---

## 5. Email Notification

**Template**: Simple plain email to admin with:
- Subject: `[PayShield Feedback] {category}: {title}`
- Body: User email, category, title, description, page URL, screenshot link (if any), timestamp
- Sent via existing Resend integration (`src/lib/resend.ts`)

---

## 6. Admin View

**File**: `src/app/admin/feedback/page.tsx`

### Table view

- Columns: Status (badge), Category (badge), Title, User email, Page URL, Date
- Default sort: newest first
- Filters: category (Bug/Feature/All), status (New/Reviewed/Resolved/All)
- Row click expands an inline detail view showing full description + screenshot thumbnail (clickable to full size)

### Status management

- Dropdown on each row to change status: New → Reviewed → Resolved
- Updates via `PATCH /api/admin/feedback/[id]` (admin-only endpoint)
- Uses existing admin auth pattern from `src/app/api/admin/`

### Styling

- Uses existing `table.tsx`, `badge.tsx`, `select.tsx` components
- Matches existing admin layout patterns

---

## 7. Mobile

On mobile where the sidebar is hidden, the Feedback trigger is accessible from the mobile navigation menu (same position — in the system section, above Settings).

---

## 8. Files to Create/Modify

### New files
- `src/components/layout/feedback-sheet.tsx` — Sheet form component
- `src/app/api/feedback/route.ts` — POST endpoint
- `src/app/api/admin/feedback/[id]/route.ts` — PATCH endpoint for status updates
- `src/app/admin/feedback/page.tsx` — Admin feedback table view

### Modified files
- `src/components/layout/nav-items.ts` — Add Feedback + Admin nav items
- `src/components/layout/sidebar.tsx` — Render Feedback as button (opens sheet), conditionally render Admin link

### Database
- New `feedback` table with RLS policies
- New `feedback` storage bucket

---

## Verification

1. **Sidebar**: Feedback link visible for all logged-in users; Admin link visible only for admin emails
2. **Sheet form**: Opens on click, all fields work, screenshot upload shows preview, page URL auto-captured
3. **Submission**: Creates row in `feedback` table, uploads screenshot to storage, sends email to admin
4. **Validation**: Empty fields rejected, oversized files rejected, unauthenticated requests rejected
5. **Admin view**: Table loads all feedback, filters work, status updates persist
6. **Mobile**: Feedback accessible from mobile nav
7. **Toast feedback**: Success and error toasts display correctly
