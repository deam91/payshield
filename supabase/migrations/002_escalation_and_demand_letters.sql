-- supabase/migrations/002_escalation_and_demand_letters.sql
-- Extends escalation to 5 stages, adds late fee support, demand letters table

-- PROFILE: Late fee settings
ALTER TABLE profiles
  ADD COLUMN late_fee_type TEXT DEFAULT 'percentage' CHECK (late_fee_type IN ('flat', 'percentage')),
  ADD COLUMN late_fee_value DECIMAL DEFAULT 5,
  ADD COLUMN late_fee_grace_days INTEGER DEFAULT 7;

-- INVOICES: Late fee tracking
ALTER TABLE invoices
  ADD COLUMN late_fee_amount DECIMAL DEFAULT 0,
  ADD COLUMN late_fee_applied_at TIMESTAMPTZ;

-- REMINDER STAGES: Extend to 5 stages
ALTER TABLE reminder_stages
  DROP CONSTRAINT reminder_stages_stage_check,
  ADD CONSTRAINT reminder_stages_stage_check
    CHECK (stage IN ('reminder_friendly','reminder_firm','reminder_final','late_fee_warning','demand_letter'));

ALTER TABLE reminder_stages
  DROP CONSTRAINT reminder_stages_stage_number_check,
  ADD CONSTRAINT reminder_stages_stage_number_check
    CHECK (stage_number BETWEEN 1 AND 5);

-- DEMAND LETTERS
CREATE TABLE demand_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  template_used TEXT NOT NULL,
  content_html TEXT NOT NULL,
  sent_via TEXT CHECK (sent_via IN ('pdf', 'clipboard', 'email')),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE demand_letters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "demand_letters_select_own" ON demand_letters
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "demand_letters_insert_own" ON demand_letters
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "demand_letters_update_own" ON demand_letters
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "demand_letters_delete_own" ON demand_letters
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_demand_letters_invoice ON demand_letters(invoice_id);
