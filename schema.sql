CREATE TABLE IF NOT EXISTS wrapped_browsers (id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS update_signups (email text PRIMARY KEY, consent_at timestamptz NOT NULL DEFAULT now());
