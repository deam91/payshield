-- Enable pg_cron for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

-- Grant usage to postgres role (required for pg_cron)
GRANT USAGE ON SCHEMA cron TO postgres;

-- ============================================================================
-- JOB 1: Mark overdue invoices (every 5 minutes)
-- ============================================================================
-- Transitions invoices from 'sent'/'viewed' to 'overdue' when past due date.
SELECT cron.schedule(
  'mark-overdue-invoices',
  '*/5 * * * *',
  $$
    UPDATE invoices
    SET status = 'overdue'
    WHERE status IN ('sent', 'viewed')
      AND due_date < CURRENT_DATE
      AND paid_date IS NULL;
  $$
);

-- ============================================================================
-- JOB 2: Process reminder emails via Edge Function (every 5 minutes)
-- ============================================================================
-- Calls the send-reminder-email Edge Function which fetches pending
-- reminder_stages and sends emails via Resend.
-- Uses the same Vault secrets set up in 002_email_triggers.sql.
SELECT cron.schedule(
  'process-reminder-emails',
  '*/5 * * * *',
  $$
    SELECT net.http_post(
      url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'supabase_url' LIMIT 1)
             || '/functions/v1/send-reminder-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key' LIMIT 1)
      ),
      body := '{}'::jsonb
    );
  $$
);

-- NOTE: Before these jobs work, you must:
-- 1. Enable pg_cron extension in Supabase Dashboard (Database > Extensions > pg_cron)
-- 2. Enable pg_net extension (already done in 002_email_triggers.sql)
-- 3. Vault secrets must be configured (already done in 002_email_triggers.sql):
--    SELECT vault.create_secret('https://YOUR_PROJECT.supabase.co', 'supabase_url');
--    SELECT vault.create_secret('YOUR_SERVICE_ROLE_KEY', 'service_role_key');
-- 4. Deploy the Edge Function: supabase functions deploy send-reminder-email
--
-- To verify jobs are scheduled:
--   SELECT * FROM cron.job;
--
-- To check job run history:
--   SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 20;
