-- Track which welcome drip email was last sent to each user
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS welcome_email_sent integer;
