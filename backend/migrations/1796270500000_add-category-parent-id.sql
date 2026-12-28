-- Up Migration (Aman untuk production: hanya menambah kolom opsional jika belum ada)
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS parent_id integer REFERENCES categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories (parent_id);
