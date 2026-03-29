-- Enable pg_net extension for async HTTP requests from triggers
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Trigger function: when invoice status changes to 'sent', call Edge Function
CREATE OR REPLACE FUNCTION notify_invoice_sent()
RETURNS TRIGGER AS $$
DECLARE
  supabase_url TEXT := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'supabase_url' LIMIT 1);
  service_role_key TEXT := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key' LIMIT 1);
BEGIN
  -- Only fire when status changes to 'sent'
  IF NEW.status = 'sent' AND (OLD.status IS NULL OR OLD.status != 'sent') THEN
    PERFORM net.http_post(
      url := supabase_url || '/functions/v1/send-invoice-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || service_role_key
      ),
      body := jsonb_build_object(
        'record', row_to_json(NEW),
        'old_record', row_to_json(OLD)
      )
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_invoice_status_sent
  AFTER UPDATE ON invoices
  FOR EACH ROW
  WHEN (NEW.status = 'sent' AND OLD.status IS DISTINCT FROM 'sent')
  EXECUTE FUNCTION notify_invoice_sent();

-- NOTE: Before this trigger works, you must:
-- 1. Enable pg_net extension in Supabase Dashboard (Database > Extensions > pg_net)
-- 2. Store your Supabase URL and service role key in the Vault:
--
--    SELECT vault.create_secret('https://YOUR_PROJECT.supabase.co', 'supabase_url');
--    SELECT vault.create_secret('YOUR_SERVICE_ROLE_KEY', 'service_role_key');
--
-- 3. Deploy the Edge Function: supabase functions deploy send-invoice-email
--
-- Alternative (simpler): Use Supabase Database Webhooks in the Dashboard instead
-- of this trigger. Go to Database > Webhooks > Create > watch 'invoices' table
-- for UPDATE events and target the send-invoice-email Edge Function.
