CREATE TABLE IF NOT EXISTS routine_users (
 id uuid PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL,
 salt text NOT NULL, password_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS routine_sessions (
 token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES routine_users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS routine_sessions_expires_idx ON routine_sessions(expires_at);
CREATE TABLE IF NOT EXISTS routine_tasks (
 id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES routine_users(id) ON DELETE CASCADE,
 normalized_name text NOT NULL, data jsonb NOT NULL,
 checkins jsonb NOT NULL DEFAULT '[]'::jsonb,
 UNIQUE(owner_id, normalized_name)
);
