/*
# Create settings table for Groq API key persistence

## Description
Stores the Groq API key and model so both the admin UI and edge functions
can read the same configuration. Single-tenant (no auth) — the admin panel
itself is the auth boundary.

## New Tables
- `settings` (key/value store)
  - `id` (text, primary key) — setting key, e.g. "groq_api_key"
  - `value` (text) — the setting value
  - `updated_at` (timestamp)
*/

CREATE TABLE IF NOT EXISTS settings (
  id text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_settings" ON settings;
CREATE POLICY "anon_read_settings" ON settings FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_settings" ON settings;
CREATE POLICY "anon_insert_settings" ON settings FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_settings" ON settings;
CREATE POLICY "anon_update_settings" ON settings FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_settings" ON settings;
CREATE POLICY "anon_delete_settings" ON settings FOR DELETE
  TO anon, authenticated USING (true);

-- Create chat_history table for customer conversations (n8n Telegram bot)
CREATE TABLE IF NOT EXISTS chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id text,
  telegram_chat_id text,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_chat_history" ON chat_history;
CREATE POLICY "anon_read_chat_history" ON chat_history FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_chat_history" ON chat_history;
CREATE POLICY "anon_insert_chat_history" ON chat_history FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_chat_history" ON chat_history;
CREATE POLICY "anon_delete_chat_history" ON chat_history FOR DELETE
  TO anon, authenticated USING (true);
