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
-- B. Satellite tables for profile domain separation
-- (profile fields are NOT added directly to profiles — see satellite tables below)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- B1. profile_details — public-facing profile fields
-- ----------------------------------------------------------------------------
CREATE TABLE profile_details (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  bio text,
  timezone text,
  languages text[] DEFAULT '{}',
  availability_status text DEFAULT 'open'
    CHECK (availability_status IN ('open','booked','unavailable')),
  available_until date,
  rate_min numeric,
  rate_max numeric,
  show_rate boolean DEFAULT false,
  profile_url_slug text UNIQUE
);

ALTER TABLE profile_details ENABLE ROW LEVEL SECURITY;

-- Owner can read and write their own details
CREATE POLICY "profile_details_select_own" ON profile_details
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "profile_details_insert_own" ON profile_details
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profile_details_update_own" ON profile_details
  FOR UPDATE USING (auth.uid() = user_id);

-- Public can read profiles by slug (for public profile pages)
CREATE POLICY "profile_details_select_public" ON profile_details
  FOR SELECT USING (profile_url_slug IS NOT NULL);

-- ----------------------------------------------------------------------------
-- B2. match_preferences — private matching configuration
-- ----------------------------------------------------------------------------
CREATE TABLE match_preferences (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  pref_industries text[] DEFAULT '{}',
  pref_min_budget numeric,
  pref_project_sizes text[] DEFAULT '{}',
  pref_timezones text[] DEFAULT '{}'
);

ALTER TABLE match_preferences ENABLE ROW LEVEL SECURITY;

-- Only owner can read/write — never public
CREATE POLICY "match_preferences_select_own" ON match_preferences
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "match_preferences_insert_own" ON match_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "match_preferences_update_own" ON match_preferences
  FOR UPDATE USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- B3. profile_embeddings — system-generated vector data
-- ----------------------------------------------------------------------------
CREATE TABLE profile_embeddings (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  specialty_embedding vector(1536),
  embedding_updated_at timestamptz
);

ALTER TABLE profile_embeddings ENABLE ROW LEVEL SECURITY;

-- Owner can SELECT (read their own embedding status) — NO user INSERT/UPDATE
-- Service role handles all writes (embedding pipeline)
CREATE POLICY "profile_embeddings_select_own" ON profile_embeddings
  FOR SELECT USING (auth.uid() = user_id);

-- HNSW index for vector similarity search on profile embeddings
CREATE INDEX ON profile_embeddings USING hnsw (specialty_embedding vector_cosine_ops);

-- ----------------------------------------------------------------------------
-- B4. Update handle_new_user to also create the 3 new satellite rows
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  INSERT INTO public.subscription_details (user_id) VALUES (NEW.id);
  INSERT INTO public.signing_credentials (user_id) VALUES (NEW.id);
  INSERT INTO public.profile_details (user_id) VALUES (NEW.id);
  INSERT INTO public.match_preferences (user_id) VALUES (NEW.id);
  INSERT INTO public.profile_embeddings (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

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
-- H. contract_details — Phase 1 wizard fields (satellite of contracts)
-- Also resolves circular FK: proposals.auto_generated_contract_id -> contracts
-- ============================================================================
CREATE TABLE contract_details (
  contract_id uuid PRIMARY KEY REFERENCES contracts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  proposal_id uuid REFERENCES proposals(id) ON DELETE SET NULL,
  milestones jsonb DEFAULT '[]'::jsonb,
  clauses jsonb DEFAULT '[]'::jsonb,
  revision_limit int,
  kill_fee_percentage numeric,
  ip_transfer_terms text CHECK (ip_transfer_terms IN ('on_delivery','on_payment','retained')),
  plain_language_summary text,
  versions jsonb DEFAULT '[]'::jsonb
);

ALTER TABLE contract_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contract_details_select_own" ON contract_details
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "contract_details_insert_own" ON contract_details
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "contract_details_update_own" ON contract_details
  FOR UPDATE USING (auth.uid() = user_id);

-- Auto-create contract_details row when contract is created
CREATE OR REPLACE FUNCTION create_contract_details() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO contract_details (contract_id, user_id) VALUES (NEW.id, NEW.user_id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_create_contract_details
  AFTER INSERT ON contracts
  FOR EACH ROW EXECUTE FUNCTION create_contract_details();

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

-- Helper: count milestones for a given project owned by the current user.
-- Used in RLS INSERT policy to enforce per-project limit (max 5 on free tier).
-- SECURITY DEFINER so it bypasses RLS on the inner query (avoids recursion).
CREATE OR REPLACE FUNCTION count_user_milestones_in_project(p_project_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT count(*) FROM milestones WHERE project_id = p_project_id AND user_id = auth.uid();
$$;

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
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (
      get_user_tier() = 'pro'
      OR count_user_milestones_in_project(project_id) < 5
    )
  );

CREATE POLICY "milestones_update_own" ON milestones
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "milestones_delete_own" ON milestones
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- K. change_orders table
-- ============================================================================

-- Helper: count change orders for a given project owned by the current user.
-- Used in RLS INSERT policy to enforce per-project limit (max 2 on free tier).
CREATE OR REPLACE FUNCTION count_user_change_orders_in_project(p_project_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT count(*) FROM change_orders WHERE project_id = p_project_id AND user_id = auth.uid();
$$;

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
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND (
      get_user_tier() = 'pro'
      OR count_user_change_orders_in_project(project_id) < 2
    )
  );

CREATE POLICY "change_orders_update_own" ON change_orders
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "change_orders_delete_own" ON change_orders
  FOR DELETE USING (auth.uid() = user_id);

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

-- HNSW index for case_studies vector similarity search
-- (profile_embeddings HNSW index is defined in section B3 above)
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
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'profile_details') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE profile_details;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'match_preferences') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE match_preferences;
  END IF;
  -- No realtime for profile_embeddings — no need for clients to subscribe to vector changes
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
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'contract_details') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE contract_details;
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
