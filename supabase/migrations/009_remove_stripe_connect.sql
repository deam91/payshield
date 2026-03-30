-- Remove unused Stripe Connect columns
-- Stripe is only used for platform subscription billing, not invoice payments

ALTER TABLE profiles DROP COLUMN IF EXISTS stripe_account_id;
ALTER TABLE invoices DROP COLUMN IF EXISTS stripe_payment_link;
