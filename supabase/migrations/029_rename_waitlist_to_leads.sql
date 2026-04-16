-- ============================================================================
-- 029: Rename `waitlist` → `leads`
-- ============================================================================
-- The `waitlist` table was created in 019 when PayShield was a coming-soon
-- page. Now that the app is live with self-serve signup, the same table is
-- functionally a leads list (people who gave email via a free tool but
-- haven't signed up yet). Renaming so the schema matches the product reality.
--
-- Safe to run when the table is empty (or near-empty) — at the moment we run
-- this there are zero leads in production. PostgreSQL `ALTER TABLE … RENAME`
-- is metadata-only, so even with rows it's instant and non-blocking.

alter table public.waitlist rename to leads;
alter index waitlist_created_at_idx rename to leads_created_at_idx;
