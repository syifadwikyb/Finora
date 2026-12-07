-- Up Migration (Aman untuk production: hanya menambah kolom/tabel jika belum ada)

ALTER TABLE workspaces
  ADD COLUMN IF NOT EXISTS balance numeric NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS workspace_contributions (
  workspace_id      uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id           text NOT NULL,
  total_contributed numeric NOT NULL DEFAULT 0,
  total_withdrawn   numeric NOT NULL DEFAULT 0,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS workspace_transactions (
  id               serial PRIMARY KEY,
  workspace_id     uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id          text NOT NULL,
  type             text NOT NULL CHECK (type IN ('contribute', 'withdraw', 'income', 'expense')),
  title            text NOT NULL,
  amount           numeric NOT NULL CHECK (amount > 0),
  account_id       integer REFERENCES accounts(id) ON DELETE SET NULL,
  description      text,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ws_tx_workspace ON workspace_transactions (workspace_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_ws_tx_user      ON workspace_transactions (user_id);

ALTER TABLE workspace_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_transactions  ENABLE ROW LEVEL SECURITY;
