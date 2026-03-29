-- PayShield Initial Schema Migration
-- Creates all tables, RLS policies, triggers, indexes, and storage buckets

-- ============================================================================
-- EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- TABLES
-- ============================================================================

-- Profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  business_name TEXT,
  logo_url TEXT,
  email TEXT,
  default_payment_terms_days INTEGER DEFAULT 30,
  stripe_account_id TEXT,
  stripe_customer_id TEXT,
  signing_provider TEXT CHECK (signing_provider IN ('docusign', 'dropbox_sign')),
  signing_access_token TEXT,
  signing_refresh_token TEXT,
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro')),
  tos_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Clients
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Invoices
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','sent','viewed','overdue','paid','cancelled')),
  amount DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  due_date DATE NOT NULL,
  paid_date DATE,
  line_items JSONB NOT NULL DEFAULT '[]',
  notes TEXT,
  stripe_payment_link TEXT,
  view_count INTEGER DEFAULT 0,
  first_viewed_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Reminder stages
CREATE TABLE reminder_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('reminder_friendly','reminder_firm','reminder_final')),
  stage_number SMALLINT NOT NULL CHECK (stage_number BETWEEN 1 AND 3),
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  channel TEXT NOT NULL DEFAULT 'email',
  message_content TEXT,
  is_paused BOOLEAN DEFAULT false,
  is_skipped BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Contracts
CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  template_used TEXT,
  content_md TEXT NOT NULL,
  pdf_url TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','sent','signing_pending','signed_by_client','signed_by_both','active','completed')),
  sent_at TIMESTAMPTZ,
  signing_provider TEXT CHECK (signing_provider IN ('docusign', 'dropbox_sign', 'external')),
  signing_envelope_id TEXT,
  signing_url TEXT,
  client_signed_at TIMESTAMPTZ,
  user_signed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Projects
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  hourly_rate DECIMAL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','completed','archived')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Time entries
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER,
  is_running BOOLEAN DEFAULT false,
  is_billable BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  due_date DATE,
  estimated_hours DECIMAL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Expenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  amount DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  category TEXT NOT NULL CHECK (category IN ('software','travel','equipment','office','marketing','meals','other')),
  description TEXT NOT NULL,
  date DATE NOT NULL,
  receipt_url TEXT,
  is_billable BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- TRIGGER: Auto-create profile on signup
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update/insert their own profile
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Clients: full access where user_id matches
CREATE POLICY "clients_select_own" ON clients
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "clients_insert_own" ON clients
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "clients_update_own" ON clients
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "clients_delete_own" ON clients
  FOR DELETE USING (auth.uid() = user_id);

-- Invoices: full access where user_id matches
CREATE POLICY "invoices_select_own" ON invoices
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "invoices_insert_own" ON invoices
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "invoices_update_own" ON invoices
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "invoices_delete_own" ON invoices
  FOR DELETE USING (auth.uid() = user_id);

-- Reminder stages: access via invoice ownership (subquery)
CREATE POLICY "reminder_stages_select_own" ON reminder_stages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = reminder_stages.invoice_id
        AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "reminder_stages_insert_own" ON reminder_stages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = reminder_stages.invoice_id
        AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "reminder_stages_update_own" ON reminder_stages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = reminder_stages.invoice_id
        AND invoices.user_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = reminder_stages.invoice_id
        AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "reminder_stages_delete_own" ON reminder_stages
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = reminder_stages.invoice_id
        AND invoices.user_id = auth.uid()
    )
  );

-- Contracts: full access where user_id matches
CREATE POLICY "contracts_select_own" ON contracts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "contracts_insert_own" ON contracts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "contracts_update_own" ON contracts
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "contracts_delete_own" ON contracts
  FOR DELETE USING (auth.uid() = user_id);

-- Projects: full access where user_id matches
CREATE POLICY "projects_select_own" ON projects
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "projects_insert_own" ON projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "projects_update_own" ON projects
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "projects_delete_own" ON projects
  FOR DELETE USING (auth.uid() = user_id);

-- Time entries: full access where user_id matches
CREATE POLICY "time_entries_select_own" ON time_entries
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "time_entries_insert_own" ON time_entries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "time_entries_update_own" ON time_entries
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "time_entries_delete_own" ON time_entries
  FOR DELETE USING (auth.uid() = user_id);

-- Tasks: full access where user_id matches
CREATE POLICY "tasks_select_own" ON tasks
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "tasks_insert_own" ON tasks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "tasks_update_own" ON tasks
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "tasks_delete_own" ON tasks
  FOR DELETE USING (auth.uid() = user_id);

-- Expenses: full access where user_id matches
CREATE POLICY "expenses_select_own" ON expenses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "expenses_insert_own" ON expenses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expenses_update_own" ON expenses
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expenses_delete_own" ON expenses
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_invoices_user_status ON invoices(user_id, status);
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_reminder_stages_scheduled ON reminder_stages(scheduled_for)
  WHERE sent_at IS NULL AND is_paused = false AND is_skipped = false;
CREATE INDEX idx_time_entries_project ON time_entries(project_id);
CREATE INDEX idx_time_entries_running ON time_entries(user_id)
  WHERE is_running = true;
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_expenses_user_date ON expenses(user_id, date);

-- ============================================================================
-- STORAGE BUCKETS
-- ============================================================================

-- Receipts bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', false);

-- Logos bucket (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true);

-- Contract PDFs bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('contract-pdfs', 'contract-pdfs', false);

-- Storage policies: receipts (private - user can manage their own files)
CREATE POLICY "receipts_select_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "receipts_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "receipts_update_own" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]
  ) WITH CHECK (
    bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "receipts_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies: logos (public read, authenticated users manage their own)
CREATE POLICY "logos_select_public" ON storage.objects
  FOR SELECT USING (bucket_id = 'logos');

CREATE POLICY "logos_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'logos' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "logos_update_own" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'logos' AND auth.uid()::text = (storage.foldername(name))[1]
  ) WITH CHECK (
    bucket_id = 'logos' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "logos_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'logos' AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies: contract-pdfs (private - user can manage their own files)
CREATE POLICY "contract_pdfs_select_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'contract-pdfs' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "contract_pdfs_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'contract-pdfs' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "contract_pdfs_update_own" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'contract-pdfs' AND auth.uid()::text = (storage.foldername(name))[1]
  ) WITH CHECK (
    bucket_id = 'contract-pdfs' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "contract_pdfs_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'contract-pdfs' AND auth.uid()::text = (storage.foldername(name))[1]
  );
