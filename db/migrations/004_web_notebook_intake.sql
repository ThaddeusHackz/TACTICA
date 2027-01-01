-- Web app tables: repeat-pattern notebook and file intake fingerprints.
-- Rows are scoped by an anonymous per-browser key in the application layer.
-- Only needed when DATABASE_URL is set for apps/web.
CREATE TABLE IF NOT EXISTS tactica_decisions (
  id SERIAL PRIMARY KEY,
  owner TEXT NOT NULL,
  question TEXT NOT NULL,
  cue TEXT NOT NULL,
  chosen TEXT NOT NULL,
  rejected TEXT NOT NULL,
  falsifier TEXT NOT NULL DEFAULT '',
  evidence TEXT NOT NULL DEFAULT '',
  confirmations INTEGER NOT NULL DEFAULT 0,
  reversals INTEGER NOT NULL DEFAULT 0,
  missing INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tactica_decisions_owner_idx ON tactica_decisions (owner);

CREATE TABLE IF NOT EXISTS tactica_intake_assets (
  id SERIAL PRIMARY KEY,
  owner TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  file_name TEXT NOT NULL,
  kind TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  rights_type TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS tactica_intake_owner_sha_idx ON tactica_intake_assets (owner, sha256);

-- Deny direct access through public API roles (for example Supabase anon); the app connects as owner.
ALTER TABLE tactica_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tactica_intake_assets ENABLE ROW LEVEL SECURITY;
