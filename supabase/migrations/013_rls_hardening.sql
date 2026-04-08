-- ============================================================================
-- 013: RLS & Security Hardening
-- Satellite tables for domain separation, tier limits, private PDF bucket
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper: detect if the current caller is using the service_role key
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_service_role() RETURNS boolean
LANGUAGE plpgsql STABLE AS $$
BEGIN
  RETURN coalesce(
    current_setting('request.jwt.claims', true)::json->>'role',
    ''
  ) = 'service_role';
END;
$$;

-- ============================================================================
-- SATELLITE TABLES - protected fields separated by domain
-- Simple RLS: users can SELECT own rows, no INSERT/UPDATE/DELETE for users
-- Service role bypasses RLS entirely (webhooks, cron, admin client)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. subscription_details - billing domain (profiles)
-- ----------------------------------------------------------------------------
CREATE TABLE subscription_details (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro')),
  stripe_customer_id TEXT
);

ALTER TABLE subscription_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subscription_details_select_own" ON subscription_details
  FOR SELECT USING (auth.uid() = user_id);

-- Migrate data
INSERT INTO subscription_details (user_id, subscription_tier, stripe_customer_id)
SELECT id, coalesce(subscription_tier, 'free'), stripe_customer_id
FROM profiles;

-- Drop from profiles
ALTER TABLE profiles DROP COLUMN IF EXISTS subscription_tier;
ALTER TABLE profiles DROP COLUMN IF EXISTS stripe_customer_id;

-- ----------------------------------------------------------------------------
-- 2. signing_credentials - e-signature auth domain (profiles)
-- ----------------------------------------------------------------------------
CREATE TABLE signing_credentials (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  signing_provider TEXT CHECK (signing_provider IN ('docusign', 'dropbox_sign')),
  signing_access_token TEXT,
  signing_refresh_token TEXT
);

ALTER TABLE signing_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "signing_credentials_select_own" ON signing_credentials
  FOR SELECT USING (auth.uid() = user_id);

-- Migrate data
INSERT INTO signing_credentials (user_id, signing_provider, signing_access_token, signing_refresh_token)
SELECT id, signing_provider, signing_access_token, signing_refresh_token
FROM profiles;

-- Drop from profiles
ALTER TABLE profiles DROP COLUMN IF EXISTS signing_provider;
ALTER TABLE profiles DROP COLUMN IF EXISTS signing_access_token;
ALTER TABLE profiles DROP COLUMN IF EXISTS signing_refresh_token;

-- ----------------------------------------------------------------------------
-- 3. invoice_metrics - system-managed invoice data
-- ----------------------------------------------------------------------------
CREATE TABLE invoice_metrics (
  invoice_id UUID PRIMARY KEY REFERENCES invoices(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  late_fee_amount DECIMAL NOT NULL DEFAULT 0,
  late_fee_applied_at TIMESTAMPTZ,
  view_count INTEGER NOT NULL DEFAULT 0,
  first_viewed_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ
);

ALTER TABLE invoice_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invoice_metrics_select_own" ON invoice_metrics
  FOR SELECT USING (auth.uid() = user_id);

-- Migrate data
INSERT INTO invoice_metrics (invoice_id, user_id, late_fee_amount, late_fee_applied_at, view_count, first_viewed_at, last_viewed_at)
SELECT id, user_id, coalesce(late_fee_amount, 0), late_fee_applied_at, coalesce(view_count, 0), first_viewed_at, last_viewed_at
FROM invoices;

-- Drop from invoices
ALTER TABLE invoices DROP COLUMN IF EXISTS late_fee_amount;
ALTER TABLE invoices DROP COLUMN IF EXISTS late_fee_applied_at;
ALTER TABLE invoices DROP COLUMN IF EXISTS view_count;
ALTER TABLE invoices DROP COLUMN IF EXISTS first_viewed_at;
ALTER TABLE invoices DROP COLUMN IF EXISTS last_viewed_at;

-- Auto-create metrics row when invoice is created
CREATE OR REPLACE FUNCTION create_invoice_metrics() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO invoice_metrics (invoice_id, user_id) VALUES (NEW.id, NEW.user_id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_create_invoice_metrics
  AFTER INSERT ON invoices
  FOR EACH ROW EXECUTE FUNCTION create_invoice_metrics();

-- ----------------------------------------------------------------------------
-- 4. contract_workflow - system-managed contract lifecycle
-- ----------------------------------------------------------------------------
CREATE TABLE contract_workflow (
  contract_id UUID PRIMARY KEY REFERENCES contracts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','signing_pending','signed_by_client','signed_by_both','active','completed')),
  signing_envelope_id TEXT,
  signing_url TEXT,
  client_signed_at TIMESTAMPTZ,
  user_signed_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ
);

ALTER TABLE contract_workflow ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contract_workflow_select_own" ON contract_workflow
  FOR SELECT USING (auth.uid() = user_id);

-- Migrate data
INSERT INTO contract_workflow (contract_id, user_id, status, signing_envelope_id, signing_url, client_signed_at, user_signed_at, sent_at)
SELECT id, user_id, coalesce(status, 'draft'), signing_envelope_id, signing_url, client_signed_at, user_signed_at, sent_at
FROM contracts;

-- Drop from contracts
ALTER TABLE contracts DROP COLUMN IF EXISTS status;
ALTER TABLE contracts DROP COLUMN IF EXISTS signing_envelope_id;
ALTER TABLE contracts DROP COLUMN IF EXISTS signing_url;
ALTER TABLE contracts DROP COLUMN IF EXISTS client_signed_at;
ALTER TABLE contracts DROP COLUMN IF EXISTS user_signed_at;
ALTER TABLE contracts DROP COLUMN IF EXISTS sent_at;
-- Keep signing_provider on contracts - it's user-selectable metadata, not lifecycle state
-- Actually it was on contracts table for the contract-level provider choice
-- but also on profiles for the user-level default. Leaving profiles' copy dropped, contracts' stays.

-- Auto-create workflow row when contract is created
CREATE OR REPLACE FUNCTION create_contract_workflow() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO contract_workflow (contract_id, user_id) VALUES (NEW.id, NEW.user_id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_create_contract_workflow
  AFTER INSERT ON contracts
  FOR EACH ROW EXECUTE FUNCTION create_contract_workflow();

-- ============================================================================
-- Update handle_new_user to also create satellite rows
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  INSERT INTO public.subscription_details (user_id) VALUES (NEW.id);
  INSERT INTO public.signing_credentials (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Issue 3: Tighten notifications INSERT policy
-- ============================================================================
DROP POLICY IF EXISTS "Service role can insert notifications" ON notifications;

CREATE POLICY "Users can insert own notifications"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- Issue 4: Make pdfs bucket private + migrate stored URLs to paths
-- ============================================================================
UPDATE storage.buckets SET public = false WHERE id = 'pdfs';

DROP POLICY IF EXISTS "Public PDF read access" ON storage.objects;

CREATE POLICY "pdfs_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);

UPDATE invoices
  SET pdf_url = regexp_replace(pdf_url, '^.*/storage/v1/object/public/pdfs/', '')
  WHERE pdf_url IS NOT NULL
    AND pdf_url LIKE '%/storage/v1/object/public/pdfs/%';

UPDATE contracts
  SET pdf_url = regexp_replace(pdf_url, '^.*/storage/v1/object/public/pdfs/', '')
  WHERE pdf_url IS NOT NULL
    AND pdf_url LIKE '%/storage/v1/object/public/pdfs/%';

-- ============================================================================
-- Issue 6: Explicit profile DELETE deny
-- ============================================================================
CREATE POLICY "profiles_delete_denied" ON profiles
  FOR DELETE USING (false);

-- ============================================================================
-- Subscription tier limits enforced at the RLS level
-- subscription_tier now lives in subscription_details table
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_tier() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT coalesce(subscription_tier, 'free')
  FROM subscription_details
  WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION count_this_month(tbl text, uid uuid) RETURNS bigint
LANGUAGE plpgsql STABLE SECURITY DEFINER AS $$
DECLARE
  cnt bigint;
BEGIN
  EXECUTE format(
    'SELECT count(*) FROM %I WHERE user_id = $1 AND created_at >= date_trunc(''month'', now())',
    tbl
  ) INTO cnt USING uid;
  RETURN cnt;
END;
$$;

-- Invoices: free = 3/month
DROP POLICY IF EXISTS "invoices_insert_own" ON invoices;
CREATE POLICY "invoices_insert_own" ON invoices
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (get_user_tier() = 'pro' OR count_this_month('invoices', auth.uid()) < 3)
  );

-- Contracts: free = 1/month
DROP POLICY IF EXISTS "contracts_insert_own" ON contracts;
CREATE POLICY "contracts_insert_own" ON contracts
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (get_user_tier() = 'pro' OR count_this_month('contracts', auth.uid()) < 1)
  );

-- Projects: free = 3 total
DROP POLICY IF EXISTS "projects_insert_own" ON projects;
CREATE POLICY "projects_insert_own" ON projects
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (get_user_tier() = 'pro' OR (SELECT count(*) FROM projects WHERE user_id = auth.uid()) < 3)
  );

-- Expenses: free = 10/month
DROP POLICY IF EXISTS "expenses_insert_own" ON expenses;
CREATE POLICY "expenses_insert_own" ON expenses
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (get_user_tier() = 'pro' OR count_this_month('expenses', auth.uid()) < 10)
  );

-- Reminder stages: free = stage 1 only, pro = up to stage 5
CREATE OR REPLACE FUNCTION guard_reminder_stage_tier() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  tier text;
  max_stage int;
BEGIN
  IF is_service_role() THEN RETURN NEW; END IF;

  SELECT coalesce(sd.subscription_tier, 'free') INTO tier
  FROM subscription_details sd
  WHERE sd.user_id = auth.uid();

  max_stage := CASE WHEN tier = 'pro' THEN 5 ELSE 1 END;

  IF NEW.stage_number > max_stage THEN
    RAISE EXCEPTION 'Upgrade to Pro to use reminder stage %', NEW.stage_number;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_reminder_stage_tier
  BEFORE INSERT ON reminder_stages
  FOR EACH ROW EXECUTE FUNCTION guard_reminder_stage_tier();

-- ============================================================================
-- Enable realtime on new tables
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE subscription_details;
ALTER PUBLICATION supabase_realtime ADD TABLE contract_workflow;
ALTER PUBLICATION supabase_realtime ADD TABLE invoice_metrics;
ALTER PUBLICATION supabase_realtime ADD TABLE promotions;
ALTER PUBLICATION supabase_realtime ADD TABLE promotion_dismissals;
