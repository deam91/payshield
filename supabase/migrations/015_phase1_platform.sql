-- ============================================================================
-- 015: Phase 1 Platform — Freelancer Profile, Matching, Proposals, Milestones
-- Adds pgvector support, extends profiles/projects/contracts/clients, and
-- creates new tables: specialty_stack, case_studies, proof_of_work_cards,
-- proposal_templates, proposals, milestones, change_orders, matches.
-- Also adds HNSW vector indexes, realtime subscriptions, and deliverables
-- storage bucket.
-- ============================================================================

-- ============================================================================
-- A. Enable pgvector
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================================
-- B. Extend profiles table
-- ============================================================================
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS timezone text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS languages text[] DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS availability_status text DEFAULT 'open'
  CHECK (availability_status IN ('open','booked','unavailable'));
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS available_until date;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS rate_min numeric;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS rate_max numeric;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS show_rate boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profile_url_slug text UNIQUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS specialty_embedding vector(1536);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS embedding_updated_at timestamptz;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS match_pref_industries text[] DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS match_pref_min_budget numeric;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS match_pref_project_sizes text[] DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS match_pref_timezones text[] DEFAULT '{}';

-- ============================================================================
-- C. specialty_stack table
-- ============================================================================
CREATE TABLE specialty_stack (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  tag text NOT NULL,
  category text NOT NULL CHECK (category IN ('tech','industry','service-type')),
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE specialty_stack ENABLE ROW LEVEL SECURITY;

CREATE POLICY "specialty_stack_select_own" ON specialty_stack
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "specialty_stack_update_own" ON specialty_stack
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "specialty_stack_delete_own" ON specialty_stack
  FOR DELETE USING (auth.uid() = user_id);

-- INSERT policy with tier limit (max 10 on free)
CREATE POLICY "specialty_stack_insert_own" ON specialty_stack
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (
      get_user_tier() = 'pro'
      OR (SELECT count(*) FROM specialty_stack WHERE user_id = auth.uid()) < 10
    )
  );

-- Trigger: enforce specialty stack tier limit (bypass for service role)
CREATE OR REPLACE FUNCTION guard_specialty_stack_tier() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE tier text; cnt bigint;
BEGIN
  IF is_service_role() THEN RETURN NEW; END IF;
  SELECT get_user_tier() INTO tier;
  IF tier = 'pro' THEN RETURN NEW; END IF;
  SELECT count(*) INTO cnt FROM specialty_stack
    WHERE user_id = NEW.user_id FOR UPDATE;
  IF cnt >= 10 THEN
    RAISE EXCEPTION 'Upgrade to Pro for more than 10 specialty tags';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_guard_specialty_stack_tier
  BEFORE INSERT ON specialty_stack
  FOR EACH ROW EXECUTE FUNCTION guard_specialty_stack_tier();

-- ============================================================================
-- D. case_studies table
-- ============================================================================
CREATE TABLE case_studies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  problem text NOT NULL,
  solution text NOT NULL,
  result_metric text,
  client_industry text,
  is_client_verified boolean DEFAULT false,
  verified_at timestamptz,
  testimonial_quote text,
  is_public boolean DEFAULT true,
  display_order int DEFAULT 0,
  outcome_embedding vector(1536),
  embedding_updated_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE case_studies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "case_studies_select_own" ON case_studies
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "case_studies_select_public" ON case_studies
  FOR SELECT USING (is_public = true);

CREATE POLICY "case_studies_update_own" ON case_studies
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "case_studies_delete_own" ON case_studies
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "case_studies_insert_own" ON case_studies
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (
      get_user_tier() = 'pro'
      OR (SELECT count(*) FROM case_studies WHERE user_id = auth.uid()) < 2
    )
  );

-- Trigger: enforce case study tier limit (bypass for service role)
CREATE OR REPLACE FUNCTION guard_case_study_tier() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE tier text; cnt bigint;
BEGIN
  IF is_service_role() THEN RETURN NEW; END IF;
  SELECT get_user_tier() INTO tier;
  IF tier = 'pro' THEN RETURN NEW; END IF;
  SELECT count(*) INTO cnt FROM case_studies
    WHERE user_id = NEW.user_id FOR UPDATE;
  IF cnt >= 2 THEN
    RAISE EXCEPTION 'Upgrade to Pro to add more case studies';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_case_study_tier
  BEFORE INSERT ON case_studies
  FOR EACH ROW EXECUTE FUNCTION guard_case_study_tier();

-- ============================================================================
-- E. proof_of_work_cards table
-- ============================================================================
CREATE TABLE proof_of_work_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  case_study_id uuid REFERENCES case_studies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  project_type text,
  outcome_metric text,
  client_industry text,
  shareable_slug text UNIQUE,
  og_image_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE proof_of_work_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pow_cards_select_own" ON proof_of_work_cards
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "pow_cards_select_public" ON proof_of_work_cards
  FOR SELECT USING (shareable_slug IS NOT NULL);

CREATE POLICY "pow_cards_insert_own" ON proof_of_work_cards
  FOR INSERT WITH CHECK (auth.uid() = user_id AND get_user_tier() = 'pro');

CREATE POLICY "pow_cards_update_own" ON proof_of_work_cards
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "pow_cards_delete_own" ON proof_of_work_cards
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- F. proposal_templates table
-- ============================================================================
CREATE TABLE proposal_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  intro_template text,
  scope_template text,
  pricing_notes_template text,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE proposal_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proposal_templates_select_own" ON proposal_templates
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "proposal_templates_insert_own" ON proposal_templates
  FOR INSERT WITH CHECK (auth.uid() = user_id AND get_user_tier() = 'pro');

CREATE POLICY "proposal_templates_update_own" ON proposal_templates
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "proposal_templates_delete_own" ON proposal_templates
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- G. proposals table
-- auto_generated_contract_id FK to contracts added after contracts exists (see H)
-- ============================================================================
CREATE TABLE proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  template_id uuid REFERENCES proposal_templates(id) ON DELETE SET NULL,
  title text NOT NULL,
  intro text,
  scope text,
  milestones jsonb DEFAULT '[]'::jsonb,
  pricing_breakdown jsonb DEFAULT '[]'::jsonb,
  case_study_refs uuid[] DEFAULT '{}',
  timeline_weeks int,
  status text DEFAULT 'draft'
    CHECK (status IN ('draft','sent','viewed','accepted','declined','expired')),
  viewed_at timestamptz,
  time_spent_seconds int,
  accepted_at timestamptz,
  declined_at timestamptz,
  auto_generated_contract_id uuid,  -- FK constraint added below after contracts table
  pdf_url text,
  sent_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proposals_select_own" ON proposals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "proposals_insert_own" ON proposals
  FOR INSERT WITH CHECK (auth.uid() = user_id AND get_user_tier() = 'pro');

CREATE POLICY "proposals_update_own" ON proposals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "proposals_delete_own" ON proposals
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- H. Extend contracts table
-- Also resolves circular FK: proposals.auto_generated_contract_id -> contracts
-- ============================================================================
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS proposal_id uuid REFERENCES proposals(id) ON DELETE SET NULL;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS milestones jsonb DEFAULT '[]'::jsonb;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS clauses jsonb DEFAULT '[]'::jsonb;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS revision_limit int;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS kill_fee_percentage numeric;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS ip_transfer_terms text
  CHECK (ip_transfer_terms IN ('on_delivery','on_payment','retained'));
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS plain_language_summary text;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS versions jsonb DEFAULT '[]'::jsonb;

-- Now that contracts exists, add the FK from proposals back to contracts
ALTER TABLE proposals ADD CONSTRAINT proposals_auto_generated_contract_id_fkey
  FOREIGN KEY (auto_generated_contract_id) REFERENCES contracts(id) ON DELETE SET NULL;

-- ============================================================================
-- I. Extend projects table
-- ============================================================================
ALTER TABLE projects ADD COLUMN IF NOT EXISTS contract_id uuid REFERENCES contracts(id) ON DELETE SET NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS portal_token uuid DEFAULT gen_random_uuid();
ALTER TABLE projects ADD COLUMN IF NOT EXISTS portal_enabled boolean DEFAULT false;

-- ============================================================================
-- J. milestones table
-- ============================================================================
CREATE TABLE milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  contract_id uuid REFERENCES contracts(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  deliverable_description text,
  due_date date,
  amount numeric,
  status text DEFAULT 'not_started'
    CHECK (status IN ('not_started','in_progress','delivered','under_review','approved','revision_requested')),
  deliverable_files jsonb DEFAULT '[]'::jsonb,
  revision_count int DEFAULT 0,
  revision_limit int,
  revision_requests jsonb DEFAULT '[]'::jsonb,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "milestones_select_own" ON milestones
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "milestones_insert_own" ON milestones
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "milestones_update_own" ON milestones
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "milestones_delete_own" ON milestones
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger: enforce milestone tier limit per project (bypass for service role)
CREATE OR REPLACE FUNCTION guard_milestone_tier() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE tier text; cnt bigint;
BEGIN
  IF is_service_role() THEN RETURN NEW; END IF;
  SELECT get_user_tier() INTO tier;
  IF tier = 'pro' THEN RETURN NEW; END IF;
  SELECT count(*) INTO cnt FROM milestones
    WHERE project_id = NEW.project_id AND user_id = NEW.user_id FOR UPDATE;
  IF cnt >= 5 THEN
    RAISE EXCEPTION 'Upgrade to Pro for more than 5 milestones per project';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_milestone_tier
  BEFORE INSERT ON milestones
  FOR EACH ROW EXECUTE FUNCTION guard_milestone_tier();

-- ============================================================================
-- K. change_orders table
-- ============================================================================
CREATE TABLE change_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  milestone_id uuid REFERENCES milestones(id) ON DELETE CASCADE NOT NULL,
  description text NOT NULL,
  additional_amount numeric DEFAULT 0,
  timeline_impact_days int DEFAULT 0,
  status text DEFAULT 'draft'
    CHECK (status IN ('draft','sent','approved','declined')),
  sent_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE change_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "change_orders_select_own" ON change_orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "change_orders_insert_own" ON change_orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "change_orders_update_own" ON change_orders
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "change_orders_delete_own" ON change_orders
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger: enforce change order tier limit per project (bypass for service role)
CREATE OR REPLACE FUNCTION guard_change_order_tier() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE tier text; cnt bigint;
BEGIN
  IF is_service_role() THEN RETURN NEW; END IF;
  SELECT get_user_tier() INTO tier;
  IF tier = 'pro' THEN RETURN NEW; END IF;
  SELECT count(*) INTO cnt FROM change_orders
    WHERE project_id = NEW.project_id AND user_id = NEW.user_id FOR UPDATE;
  IF cnt >= 2 THEN
    RAISE EXCEPTION 'Upgrade to Pro for more than 2 change orders per project';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_change_order_tier
  BEFORE INSERT ON change_orders
  FOR EACH ROW EXECUTE FUNCTION guard_change_order_tier();

-- ============================================================================
-- L. matches table + pgvector indexes
-- ============================================================================
CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  freelancer_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  vector_similarity numeric,
  match_score int CHECK (match_score BETWEEN 0 AND 100),
  match_reasons text[] DEFAULT '{}',
  matched_case_study_ids uuid[] DEFAULT '{}',
  status text DEFAULT 'pending'
    CHECK (status IN ('pending','viewed','accepted','declined')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(project_id, freelancer_id)
);

ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "matches_select_own" ON matches
  FOR SELECT USING (auth.uid() = freelancer_id);

CREATE POLICY "matches_update_own" ON matches
  FOR UPDATE USING (auth.uid() = freelancer_id);

-- No INSERT policy for users — matches are created exclusively by service role
-- (e.g. the matching background job). Direct user inserts are intentionally blocked.

-- HNSW indexes for vector similarity search
CREATE INDEX ON profiles USING hnsw (specialty_embedding vector_cosine_ops);
CREATE INDEX ON case_studies USING hnsw (outcome_embedding vector_cosine_ops);

-- Extend projects with problem embedding for matching
ALTER TABLE projects ADD COLUMN IF NOT EXISTS problem_embedding vector(1536);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS embedding_updated_at timestamptz;
CREATE INDEX ON projects USING hnsw (problem_embedding vector_cosine_ops);

-- ============================================================================
-- M. Extend clients table
-- ============================================================================
ALTER TABLE clients ADD COLUMN IF NOT EXISTS industry text;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS company_size_range text
  CHECK (company_size_range IN ('1-10','11-50','51-200','200+'));
ALTER TABLE clients ADD COLUMN IF NOT EXISTS website text;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS brief_quality_score int;

-- ============================================================================
-- N. Realtime subscriptions
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'proposals') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE proposals;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'milestones') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE milestones;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'matches') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE matches;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'change_orders') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE change_orders;
  END IF;
END $$;

-- ============================================================================
-- O. Storage bucket for deliverables
-- ============================================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('deliverables', 'deliverables', false)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "deliverables_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'deliverables' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "deliverables_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'deliverables' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "deliverables_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'deliverables' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'deliverables' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "deliverables_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'deliverables' AND (storage.foldername(name))[1] = auth.uid()::text);
