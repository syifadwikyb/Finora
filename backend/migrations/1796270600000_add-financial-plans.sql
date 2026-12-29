-- Up Migration (Aman untuk production: hanya menambah tabel baru jika belum ada)
CREATE TABLE IF NOT EXISTS financial_plans (
  id          serial PRIMARY KEY,
  user_id     text NOT NULL,
  title       text NOT NULL,
  type        text NOT NULL CHECK (type IN ('income', 'expense')),
  amount      numeric NOT NULL CHECK (amount > 0),
  category_id integer REFERENCES categories(id) ON DELETE SET NULL,
  account_id  integer REFERENCES accounts(id) ON DELETE SET NULL,
  plan_date   date NOT NULL,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_plans_user_date
  ON financial_plans (user_id, plan_date);
