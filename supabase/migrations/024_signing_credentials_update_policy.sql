-- Allow users to update their own signing credentials (tokens from OAuth callbacks).
CREATE POLICY "signing_credentials_update_own" ON signing_credentials
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Also allow INSERT for the upsert in case the row doesn't exist yet
-- (accounts created before the handle_new_user trigger was added).
CREATE POLICY "signing_credentials_insert_own" ON signing_credentials
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Backfill: ensure every existing user has a signing_credentials row
INSERT INTO signing_credentials (user_id)
SELECT id FROM profiles
WHERE id NOT IN (SELECT user_id FROM signing_credentials)
ON CONFLICT DO NOTHING;
