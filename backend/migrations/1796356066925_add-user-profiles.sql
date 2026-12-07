-- Up Migration
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id    text PRIMARY KEY,
  username   text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Down Migration