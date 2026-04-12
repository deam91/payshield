-- Link invoices to contracts and milestones
ALTER TABLE invoices
  ADD COLUMN contract_id uuid REFERENCES contracts(id) ON DELETE SET NULL,
  ADD COLUMN milestone_id uuid REFERENCES milestones(id) ON DELETE SET NULL;

CREATE INDEX idx_invoices_contract_id ON invoices(contract_id) WHERE contract_id IS NOT NULL;
CREATE INDEX idx_invoices_milestone_id ON invoices(milestone_id) WHERE milestone_id IS NOT NULL;

-- Add late payment configuration to contract_details
ALTER TABLE contract_details
  ADD COLUMN late_payment_limit_days integer NOT NULL DEFAULT 14,
  ADD COLUMN demand_letter_offset_days integer NOT NULL DEFAULT 3;

-- Add profile-level default for standalone invoices
ALTER TABLE profiles
  ADD COLUMN late_payment_limit_days integer NOT NULL DEFAULT 14;
