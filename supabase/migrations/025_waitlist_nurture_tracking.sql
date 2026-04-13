-- ============================================================================
-- 025: Waitlist nurture sequence tracking
-- ============================================================================

-- Track which nurture email has been sent (integer index, null = none sent).
-- Mirrors the welcome_email_sent pattern on profiles.
ALTER TABLE public.waitlist
  ADD COLUMN IF NOT EXISTS nurture_email_sent integer;
