-- ============================================================================
-- 016: Proposal client-facing view token
-- Adds view_token to proposals so clients can view/accept/decline via a
-- public URL without logging in (mirrors the portal_token pattern on projects).
-- ============================================================================

ALTER TABLE proposals
  ADD COLUMN IF NOT EXISTS view_token uuid DEFAULT gen_random_uuid() UNIQUE;

-- Backfill existing rows that have a NULL view_token
UPDATE proposals SET view_token = gen_random_uuid() WHERE view_token IS NULL;

-- Make it non-nullable going forward
ALTER TABLE proposals ALTER COLUMN view_token SET NOT NULL;

-- Index for fast token lookup
CREATE INDEX IF NOT EXISTS proposals_view_token_idx ON proposals (view_token);
