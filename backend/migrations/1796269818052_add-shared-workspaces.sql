-- Up Migration

CREATE TABLE IF NOT EXISTS workspaces (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  mode        text NOT NULL DEFAULT 'envelope',
  is_personal boolean NOT NULL DEFAULT false,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_workspaces_personal
  ON workspaces (created_by) WHERE is_personal;

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      text NOT NULL,
  role         text NOT NULL CHECK (role IN ('owner','member')),
  joined_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_members_user ON workspace_members (user_id);

CREATE TABLE IF NOT EXISTS workspace_invites (
  code         text PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by   text NOT NULL,
  expires_at   timestamptz NOT NULL,
  used_by      text,
  used_at      timestamptz
);

ALTER TABLE accounts     ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES workspaces(id);
ALTER TABLE categories   ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES workspaces(id);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES workspaces(id);
ALTER TABLE transfers    ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES workspaces(id);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS created_by text;
ALTER TABLE transfers    ADD COLUMN IF NOT EXISTS created_by text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'normal';
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS transfer_group_id uuid;

CREATE INDEX IF NOT EXISTS idx_accounts_ws     ON accounts (workspace_id);
CREATE INDEX IF NOT EXISTS idx_categories_ws   ON categories (workspace_id);
CREATE INDEX IF NOT EXISTS idx_transactions_ws ON transactions (workspace_id, transaction_date);
CREATE INDEX IF NOT EXISTS idx_transfers_ws    ON transfers (workspace_id);

-- Backfill data lama
INSERT INTO workspaces (name, is_personal, created_by)
SELECT 'Pribadi', true, u FROM (
  SELECT user_id AS u FROM accounts
  UNION SELECT user_id FROM categories
  UNION SELECT user_id FROM transactions
  UNION SELECT user_id FROM transfers
) x
WHERE u IS NOT NULL
ON CONFLICT (created_by) WHERE is_personal DO NOTHING;

INSERT INTO workspace_members (workspace_id, user_id, role)
SELECT id, created_by, 'owner' FROM workspaces WHERE is_personal
ON CONFLICT DO NOTHING;

UPDATE accounts t SET workspace_id = w.id FROM workspaces w
WHERE w.is_personal AND w.created_by = t.user_id AND t.workspace_id IS NULL;
UPDATE categories t SET workspace_id = w.id FROM workspaces w
WHERE w.is_personal AND w.created_by = t.user_id AND t.workspace_id IS NULL;
UPDATE transactions t SET workspace_id = w.id, created_by = COALESCE(t.created_by, t.user_id)
FROM workspaces w
WHERE w.is_personal AND w.created_by = t.user_id AND t.workspace_id IS NULL;
UPDATE transfers t SET workspace_id = w.id, created_by = COALESCE(t.created_by, t.user_id)
FROM workspaces w
WHERE w.is_personal AND w.created_by = t.user_id AND t.workspace_id IS NULL;

-- Trigger untuk data baru
CREATE OR REPLACE FUNCTION personal_workspace_id(p_user text)
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE ws uuid;
BEGIN
  INSERT INTO workspaces (name, is_personal, created_by)
  VALUES ('Pribadi', true, p_user)
  ON CONFLICT (created_by) WHERE is_personal DO NOTHING;
  SELECT id INTO ws FROM workspaces WHERE created_by = p_user AND is_personal;
  INSERT INTO workspace_members (workspace_id, user_id, role)
  VALUES (ws, p_user, 'owner') ON CONFLICT DO NOTHING;
  RETURN ws;
END $$;

CREATE OR REPLACE FUNCTION fill_workspace()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.workspace_id IS NULL AND NEW.user_id IS NOT NULL THEN
    NEW.workspace_id := personal_workspace_id(NEW.user_id::text);
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION fill_workspace_creator()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.workspace_id IS NULL AND NEW.user_id IS NOT NULL THEN
    NEW.workspace_id := personal_workspace_id(NEW.user_id::text);
  END IF;
  NEW.created_by := COALESCE(NEW.created_by, NEW.user_id::text);
  RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_accounts_ws BEFORE INSERT ON accounts
  FOR EACH ROW EXECUTE FUNCTION fill_workspace();
CREATE OR REPLACE TRIGGER trg_categories_ws BEFORE INSERT ON categories
  FOR EACH ROW EXECUTE FUNCTION fill_workspace();
CREATE OR REPLACE TRIGGER trg_transactions_ws BEFORE INSERT ON transactions
  FOR EACH ROW EXECUTE FUNCTION fill_workspace_creator();
CREATE OR REPLACE TRIGGER trg_transfers_ws BEFORE INSERT ON transfers
  FOR EACH ROW EXECUTE FUNCTION fill_workspace_creator();

ALTER TABLE workspaces        ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_invites ENABLE ROW LEVEL SECURITY;

-- Down Migration
-- Sengaja hanya mematikan trigger. Tabel, kolom, dan data tetap disimpan.
DROP TRIGGER IF EXISTS trg_accounts_ws ON accounts;
DROP TRIGGER IF EXISTS trg_categories_ws ON categories;
DROP TRIGGER IF EXISTS trg_transactions_ws ON transactions;
DROP TRIGGER IF EXISTS trg_transfers_ws ON transfers;
DROP FUNCTION IF EXISTS fill_workspace();
DROP FUNCTION IF EXISTS fill_workspace_creator();
DROP FUNCTION IF EXISTS personal_workspace_id(text);