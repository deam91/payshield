# Phase 1 - Code Audit Report

**Date:** 2026-04-04 **Branch:** `feature/phase1-platform`

---

## Severity Summary

| Severity | Count |
| -------- | ----- |
| Critical | 2     |
| High     | 3     |
| Medium   | 5     |
| Low      | 8     |

---

## CRITICAL

### 1. Embedding pipeline never triggered

`src/lib/embeddings.ts` defines `triggerEmbedding()` but it is **never called**
anywhere. Profile edits, case study saves, and specialty stack changes do not
trigger embedding generation. Without profile embeddings, the AI matching engine
is completely non-functional - no vectors to compare.

**Files missing the call:**

- `src/app/api/case-studies/route.ts` (POST)
- `src/app/api/specialty-stack/route.ts` (POST)
- `src/app/api/settings/profile/route.ts` (POST - bio/availability/rate changes)
- `src/app/api/proposals/accept/route.ts` (creates project but doesn't embed it)

**Fix:** Call `triggerEmbedding()` after each of the above saves.

---

### 2. Client portal page does not exist

`src/app/portal/[token]/page.tsx` **does not exist**. All three portal API
routes (`GET`, `/approve`, `/revision`) are implemented, but there is no React
component to render the portal. Clients cannot view milestones or approve work.

**Fix:** Create `src/app/portal/[token]/page.tsx` rendering milestone list,
approve button, revision form, freelancer branding. No auth required - validate
only via `portal_token`.

---

## HIGH

### 3. Proposal PDF generation is a 501 stub

`src/app/api/proposals/generate-pdf/route.ts` returns HTTP 501 Not Implemented.
Proposal export is completely non-functional.

---

### 4. Matching AI scoring fails silently

`src/app/api/matching/run/route.ts` wraps each AI scoring call in a bare
`catch {}`. If OpenRouter fails or is rate-limited, matches are inserted with
`match_score=0` and a generic fallback reason with no logging or user
notification. Users see low-quality or misleading match results.

**Fix:** Log the error, either skip the candidate or surface a warning to the
user.

---

### 5. Portal revision limit not enforced

`src/app/api/portal/[token]/milestones/[id]/revision/route.ts` reads
`revision_limit` from the milestone but never validates
`revision_count < revision_limit` before accepting the request. Clients can
request unlimited revisions. The DB RLS won't block this either - it's enforced
only in the API layer.

**Fix:** Add check before updating:

```ts
if (
  milestone.revision_limit !== null &&
  milestone.revision_count >= milestone.revision_limit
) {
  return NextResponse.json({ error: "Revision limit reached" }, {
    status: 403,
  });
}
```

---

## MEDIUM

### 6. No project ownership validation on milestone/change-order creation

`src/app/api/milestones/route.ts` and `src/app/api/change-orders/route.ts` POST
handlers accept a `project_id` but do NOT verify the project belongs to the
authenticated user. A user who knows a valid `project_id` (e.g., from a shared
link) could add milestones to another user's project. RLS on the `milestones`
table will eventually block the insert, but the API should reject early.

**Fix:** Add ownership check before insert:

```ts
const { data: project } = await supabase
  .from("projects")
  .select("id")
  .eq("id", project_id)
  .eq("user_id", user.id)
  .single();
if (!project) {
  return NextResponse.json({ error: "Project not found" }, { status: 404 });
}
```

---

### 7. Missing tier enforcement on case-studies POST

`src/app/api/case-studies/route.ts` POST does not call `canCreateCaseStudy()`.
The helper exists in `src/lib/tier-limits.ts` and DB RLS will block exceeding
the limit, but the user gets a cryptic Supabase error instead of a structured
`{ error: "upgrade_required", feature: "case_studies" }` response.

**Fix:** Add tier check at start of POST handler, same pattern as proposals.

---

### 8. Missing tier enforcement on specialty-stack POST

Same issue as case studies. `src/app/api/specialty-stack/route.ts` POST does not
call `canAddSpecialtyTag()`. Free users can attempt to add more than 10 tags and
get a DB error.

---

### 9. Matching API ignores match preferences

`src/app/api/matching/run/route.ts` runs cosine similarity against ALL profiles
with embeddings. It never reads from the `match_preferences` table. Freelancers
can set industry/budget/timezone preferences (Pro feature), but those
preferences are never applied when building the candidate list.

**Fix:** After top-10 selection, filter candidates against their stored
`match_preferences`.

---

### 10. Matches page queries all statuses

`src/app/(dashboard)/matches/page.tsx` loads all matches without filtering by
status. The page should default to showing `pending` matches, not already-viewed
or declined ones.

**Fix:** Add `.eq("status", "pending")` to the initial query (or expose a status
filter in the UI).

---

## LOW

### 11. No notification on proposal accept

`src/app/api/proposals/accept/route.ts` creates the contract and redirects, but
never calls `createNotification()`. The action is not recorded in the
notification feed.

### 12. No notification if auto-project creation fails

`src/lib/contracts/auto-project.ts` catches errors silently. If the
project/milestone creation fails after a contract is signed, the user is never
told - contract is marked `signed_by_both` but no project exists.

### 13. Proof-of-work cards are dead code

`proof_of_work_cards` table and types exist. No API routes, no UI. Either
implement or remove the migration column to avoid schema confusion.

### 14. Brief quality score is dead code

`clients.brief_quality_score` column exists in migration and types. No
generation logic, no API, no UI display.

### 15. Match preference tier gating inconsistent

`src/app/api/match-preferences/route.ts` PATCH does not call
`canUseFullMatchPreferences()`. Free users can save preferences via the API even
though the UI is locked. Non-breaking, but inconsistent with the three-layer
enforcement pattern.

### 16. Admin client used in public profile route

`src/app/api/profile/[slug]/route.ts` uses `createAdminClient()` to fetch public
data. Since profile data is public, the anon client with appropriate SELECT
policies would be sufficient. Admin client is overkill here and violates
least-privilege.

### 17. No timeout on matching API

`src/app/api/matching/run/route.ts` makes up to 10 parallel AI calls with no
timeout. If OpenRouter is slow, the request hangs indefinitely until Vercel's
function timeout kills it. Add `Promise.race()` with a 10s timeout.

### 18. Proposal accept returns 404 for wrong owner

`src/app/api/proposals/accept/route.ts` returns 404 when the proposal is found
but belongs to a different user. Should return 403 Forbidden to avoid confusion.

---

## Integration Checklist

| Feature                               | Status          | Notes                                   |
| ------------------------------------- | --------------- | --------------------------------------- |
| Profile edit page                     | ✅ Complete     | Renders ProfileEditClient               |
| Public profile page                   | ✅ Complete     | `/[slug]` renders correctly             |
| Sidebar (Profile, Proposals, Matches) | ✅ Complete     | All nav items present                   |
| Proposals list/new/detail pages       | ✅ Complete     | All pages render correct components     |
| Proposal send API                     | ✅ Complete     | Email + status update                   |
| Proposal accept API                   | ⚠️ Partial      | No embedding trigger, no notification   |
| Proposal PDF API                      | ❌ Stubbed      | 501 Not Implemented                     |
| Clause library                        | ✅ Complete     | Used in `contract-form.tsx`             |
| AI summary API                        | ✅ Complete     | Generates + stores summary              |
| Matches page                          | ⚠️ Partial      | Queries all statuses, not filtered      |
| Matching API                          | ⚠️ Partial      | Silent AI fail, no preference filtering |
| Portal API routes                     | ✅ Complete     | All 3 routes implemented                |
| Portal page                           | ❌ Missing      | No React component exists               |
| Portal revision limit                 | ❌ Not enforced | API doesn't check limit                 |
| DocuSign webhook                      | ✅ Complete     | Calls autoCreateProjectFromContract     |
| Dropbox Sign webhook                  | ✅ Complete     | Calls autoCreateProjectFromContract     |
| Auto-project flow                     | ✅ Complete     | Creates project + milestones            |
| Milestones API                        | ⚠️ Partial      | No ownership check, no tier check       |
| Change-orders API                     | ⚠️ Partial      | No ownership check                      |
| Case studies API                      | ⚠️ Partial      | No tier check in POST                   |
| Specialty stack API                   | ⚠️ Partial      | No tier check, no embedding trigger     |
| Match preferences API                 | ⚠️ Partial      | Saves prefs but not applied in matching |
| Embedding edge function               | ✅ Complete     | Fully implemented                       |
| Embedding trigger calls               | ❌ Missing      | `triggerEmbedding()` never called       |
| Proof-of-work cards                   | ❌ Dead code    | DB + types only, no UI/API              |
| Brief quality score                   | ❌ Dead code    | DB column only, no logic                |

---

## Recommended Fix Order

### Must fix before deploy

1. Create `src/app/portal/[token]/page.tsx`
2. Wire `triggerEmbedding()` into case-study, specialty-stack, profile, and
   project create API routes
3. Add tier validation to case-studies and specialty-stack POST
4. Add project ownership check to milestones and change-orders POST
5. Enforce revision limit in portal revision API

### Should fix

6. Implement proposal PDF generation
7. Handle AI scoring errors in matching (log + skip or notify)
8. Apply match preferences as filters in matching API
9. Add notifications for proposal accept and auto-project failure
10. Fix matches page query to default to pending status

### Nice to have / Phase 2

11. Implement proof-of-work cards UI + API
12. Implement brief quality score generation
13. Add 10s timeout to matching API
14. Replace admin client with anon client in `/api/profile/[slug]`
15. Return 403 instead of 404 for wrong-owner proposal accept
